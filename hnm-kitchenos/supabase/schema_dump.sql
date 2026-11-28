--
-- PostgreSQL database dump
--

\restrict d7Mew92nlebabSe9Dt6b0mRAK7YfepKBQtK9oK5oPZUjXiIA5nfJpARMSyJlnrJ

-- Dumped from database version 17.11
-- Dumped by pg_dump version 18.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: auth; Type: SCHEMA; Schema: -; Owner: supabase_admin
--

CREATE SCHEMA auth;


ALTER SCHEMA auth OWNER TO supabase_admin;

--
-- Name: extensions; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA extensions;


ALTER SCHEMA extensions OWNER TO postgres;

--
-- Name: graphql; Type: SCHEMA; Schema: -; Owner: supabase_admin
--

CREATE SCHEMA graphql;


ALTER SCHEMA graphql OWNER TO supabase_admin;

--
-- Name: graphql_public; Type: SCHEMA; Schema: -; Owner: supabase_admin
--

CREATE SCHEMA graphql_public;


ALTER SCHEMA graphql_public OWNER TO supabase_admin;

--
-- Name: pgbouncer; Type: SCHEMA; Schema: -; Owner: pgbouncer
--

CREATE SCHEMA pgbouncer;


ALTER SCHEMA pgbouncer OWNER TO pgbouncer;

--
-- Name: realtime; Type: SCHEMA; Schema: -; Owner: supabase_admin
--

CREATE SCHEMA realtime;


ALTER SCHEMA realtime OWNER TO supabase_admin;

--
-- Name: storage; Type: SCHEMA; Schema: -; Owner: supabase_admin
--

CREATE SCHEMA storage;


ALTER SCHEMA storage OWNER TO supabase_admin;

--
-- Name: supabase_migrations; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA supabase_migrations;


ALTER SCHEMA supabase_migrations OWNER TO postgres;

--
-- Name: vault; Type: SCHEMA; Schema: -; Owner: supabase_admin
--

CREATE SCHEMA vault;


ALTER SCHEMA vault OWNER TO supabase_admin;

--
-- Name: pg_stat_statements; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pg_stat_statements WITH SCHEMA extensions;


--
-- Name: EXTENSION pg_stat_statements; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pg_stat_statements IS 'track planning and execution statistics of all SQL statements executed';


--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


--
-- Name: supabase_vault; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS supabase_vault WITH SCHEMA vault;


--
-- Name: EXTENSION supabase_vault; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION supabase_vault IS 'Supabase Vault Extension';


--
-- Name: uuid-ossp; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA extensions;


--
-- Name: EXTENSION "uuid-ossp"; Type: COMMENT; Schema: -; Owner: 
--

COMMENT ON EXTENSION "uuid-ossp" IS 'generate universally unique identifiers (UUIDs)';


--
-- Name: aal_level; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.aal_level AS ENUM (
    'aal1',
    'aal2',
    'aal3'
);


ALTER TYPE auth.aal_level OWNER TO supabase_auth_admin;

--
-- Name: code_challenge_method; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.code_challenge_method AS ENUM (
    's256',
    'plain'
);


ALTER TYPE auth.code_challenge_method OWNER TO supabase_auth_admin;

--
-- Name: factor_status; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.factor_status AS ENUM (
    'unverified',
    'verified'
);


ALTER TYPE auth.factor_status OWNER TO supabase_auth_admin;

--
-- Name: factor_type; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.factor_type AS ENUM (
    'totp',
    'webauthn',
    'phone',
    'recovery_code'
);


ALTER TYPE auth.factor_type OWNER TO supabase_auth_admin;

--
-- Name: oauth_authorization_status; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.oauth_authorization_status AS ENUM (
    'pending',
    'approved',
    'denied',
    'expired'
);


ALTER TYPE auth.oauth_authorization_status OWNER TO supabase_auth_admin;

--
-- Name: oauth_client_type; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.oauth_client_type AS ENUM (
    'public',
    'confidential'
);


ALTER TYPE auth.oauth_client_type OWNER TO supabase_auth_admin;

--
-- Name: oauth_registration_type; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.oauth_registration_type AS ENUM (
    'dynamic',
    'manual'
);


ALTER TYPE auth.oauth_registration_type OWNER TO supabase_auth_admin;

--
-- Name: oauth_response_type; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.oauth_response_type AS ENUM (
    'code'
);


ALTER TYPE auth.oauth_response_type OWNER TO supabase_auth_admin;

--
-- Name: one_time_token_type; Type: TYPE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TYPE auth.one_time_token_type AS ENUM (
    'confirmation_token',
    'reauthentication_token',
    'recovery_token',
    'email_change_token_new',
    'email_change_token_current',
    'phone_change_token'
);


ALTER TYPE auth.one_time_token_type OWNER TO supabase_auth_admin;

--
-- Name: action; Type: TYPE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TYPE realtime.action AS ENUM (
    'INSERT',
    'UPDATE',
    'DELETE',
    'TRUNCATE',
    'ERROR'
);


ALTER TYPE realtime.action OWNER TO supabase_realtime_admin;

--
-- Name: equality_op; Type: TYPE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TYPE realtime.equality_op AS ENUM (
    'eq',
    'neq',
    'lt',
    'lte',
    'gt',
    'gte',
    'in',
    'like',
    'ilike',
    'is',
    'match',
    'imatch',
    'isdistinct'
);


ALTER TYPE realtime.equality_op OWNER TO supabase_realtime_admin;

--
-- Name: user_defined_filter; Type: TYPE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TYPE realtime.user_defined_filter AS (
	column_name text,
	op realtime.equality_op,
	value text,
	negate boolean
);


ALTER TYPE realtime.user_defined_filter OWNER TO supabase_realtime_admin;

--
-- Name: wal_column; Type: TYPE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TYPE realtime.wal_column AS (
	name text,
	type_name text,
	type_oid oid,
	value jsonb,
	is_pkey boolean,
	is_selectable boolean
);


ALTER TYPE realtime.wal_column OWNER TO supabase_realtime_admin;

--
-- Name: wal_rls; Type: TYPE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TYPE realtime.wal_rls AS (
	wal jsonb,
	is_rls_enabled boolean,
	subscription_ids uuid[],
	errors text[]
);


ALTER TYPE realtime.wal_rls OWNER TO supabase_realtime_admin;

--
-- Name: buckettype; Type: TYPE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TYPE storage.buckettype AS ENUM (
    'STANDARD',
    'ANALYTICS',
    'VECTOR'
);


ALTER TYPE storage.buckettype OWNER TO supabase_storage_admin;

--
-- Name: email(); Type: FUNCTION; Schema: auth; Owner: supabase_auth_admin
--

CREATE FUNCTION auth.email() RETURNS text
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.email', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'email')
  )::text
$$;


ALTER FUNCTION auth.email() OWNER TO supabase_auth_admin;

--
-- Name: FUNCTION email(); Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON FUNCTION auth.email() IS 'Deprecated. Use auth.jwt() -> ''email'' instead.';


--
-- Name: jwt(); Type: FUNCTION; Schema: auth; Owner: supabase_auth_admin
--

CREATE FUNCTION auth.jwt() RETURNS jsonb
    LANGUAGE sql STABLE
    AS $$
  select 
    coalesce(
        nullif(current_setting('request.jwt.claim', true), ''),
        nullif(current_setting('request.jwt.claims', true), '')
    )::jsonb
$$;


ALTER FUNCTION auth.jwt() OWNER TO supabase_auth_admin;

--
-- Name: role(); Type: FUNCTION; Schema: auth; Owner: supabase_auth_admin
--

CREATE FUNCTION auth.role() RETURNS text
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )::text
$$;


ALTER FUNCTION auth.role() OWNER TO supabase_auth_admin;

--
-- Name: FUNCTION role(); Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON FUNCTION auth.role() IS 'Deprecated. Use auth.jwt() -> ''role'' instead.';


--
-- Name: uid(); Type: FUNCTION; Schema: auth; Owner: supabase_auth_admin
--

CREATE FUNCTION auth.uid() RETURNS uuid
    LANGUAGE sql STABLE
    AS $$
  select 
  coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;


ALTER FUNCTION auth.uid() OWNER TO supabase_auth_admin;

--
-- Name: FUNCTION uid(); Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON FUNCTION auth.uid() IS 'Deprecated. Use auth.jwt() -> ''sub'' instead.';


--
-- Name: grant_pg_cron_access(); Type: FUNCTION; Schema: extensions; Owner: supabase_admin
--

CREATE FUNCTION extensions.grant_pg_cron_access() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  IF EXISTS (
    SELECT
    FROM pg_event_trigger_ddl_commands() AS ev
    JOIN pg_extension AS ext
    ON ev.objid = ext.oid
    WHERE ext.extname = 'pg_cron'
  )
  THEN
    grant usage on schema cron to postgres with grant option;

    alter default privileges in schema cron grant all on tables to postgres with grant option;
    alter default privileges in schema cron grant all on functions to postgres with grant option;
    alter default privileges in schema cron grant all on sequences to postgres with grant option;

    alter default privileges for user supabase_admin in schema cron grant all
        on sequences to postgres with grant option;
    alter default privileges for user supabase_admin in schema cron grant all
        on tables to postgres with grant option;
    alter default privileges for user supabase_admin in schema cron grant all
        on functions to postgres with grant option;

    grant all privileges on all tables in schema cron to postgres with grant option;
    revoke all on table cron.job from postgres;
    grant select on table cron.job to postgres with grant option;
    revoke trigger on cron.job_run_details from postgres;
  END IF;
END;
$$;


ALTER FUNCTION extensions.grant_pg_cron_access() OWNER TO supabase_admin;

--
-- Name: FUNCTION grant_pg_cron_access(); Type: COMMENT; Schema: extensions; Owner: supabase_admin
--

COMMENT ON FUNCTION extensions.grant_pg_cron_access() IS 'Grants access to pg_cron';


--
-- Name: grant_pg_graphql_access(); Type: FUNCTION; Schema: extensions; Owner: supabase_admin
--

CREATE FUNCTION extensions.grant_pg_graphql_access() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $_$
begin
    if not exists (
        select 1
        from pg_catalog.pg_event_trigger_ddl_commands() ev
        join pg_catalog.pg_extension e on ev.objid = e.oid
        where e.extname = 'pg_graphql'
    ) then
        return;
    end if;

    drop function if exists graphql_public.graphql;
    create or replace function graphql_public.graphql(
        "operationName" text default null,
        query text default null,
        variables jsonb default null,
        extensions jsonb default null
    )
        returns jsonb
        language sql
    as $$
        select graphql.resolve(
            query := query,
            variables := coalesce(variables, '{}'),
            "operationName" := "operationName",
            extensions := extensions
        );
    $$;

    -- Attach the wrapper to the extension so DROP EXTENSION cascades to it,
    -- which in turn triggers set_graphql_placeholder to reinstall the "not enabled" stub.
    alter extension pg_graphql add function graphql_public.graphql(text, text, jsonb, jsonb);

    grant usage on schema graphql to postgres, anon, authenticated, service_role;
    grant execute on function graphql.resolve to postgres, anon, authenticated, service_role;
    grant usage on schema graphql to postgres with grant option;
    grant usage on schema graphql_public to postgres with grant option;
end;
$_$;


ALTER FUNCTION extensions.grant_pg_graphql_access() OWNER TO supabase_admin;

--
-- Name: FUNCTION grant_pg_graphql_access(); Type: COMMENT; Schema: extensions; Owner: supabase_admin
--

COMMENT ON FUNCTION extensions.grant_pg_graphql_access() IS 'Grants access to pg_graphql';


--
-- Name: grant_pg_net_access(); Type: FUNCTION; Schema: extensions; Owner: supabase_admin
--

CREATE FUNCTION extensions.grant_pg_net_access() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_event_trigger_ddl_commands() AS ev
    JOIN pg_extension AS ext
    ON ev.objid = ext.oid
    WHERE ext.extname = 'pg_net'
  )
  THEN
    IF NOT EXISTS (
      SELECT 1
      FROM pg_roles
      WHERE rolname = 'supabase_functions_admin'
    )
    THEN
      CREATE USER supabase_functions_admin NOINHERIT CREATEROLE LOGIN NOREPLICATION;
    END IF;

    GRANT USAGE ON SCHEMA net TO supabase_functions_admin, postgres, anon, authenticated, service_role;

    IF EXISTS (
      SELECT FROM pg_extension
      WHERE extname = 'pg_net'
      -- all versions in use on existing projects as of 2025-02-20
      -- version 0.12.0 onwards don't need these applied
      AND extversion IN ('0.2', '0.6', '0.7', '0.7.1', '0.8.0', '0.10.0', '0.11.0')
    ) THEN
      ALTER function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) SECURITY DEFINER;
      ALTER function net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) SECURITY DEFINER;

      ALTER function net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) SET search_path = net;
      ALTER function net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) SET search_path = net;

      REVOKE ALL ON FUNCTION net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) FROM PUBLIC;
      REVOKE ALL ON FUNCTION net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) FROM PUBLIC;

      GRANT EXECUTE ON FUNCTION net.http_get(url text, params jsonb, headers jsonb, timeout_milliseconds integer) TO supabase_functions_admin, postgres, anon, authenticated, service_role;
      GRANT EXECUTE ON FUNCTION net.http_post(url text, body jsonb, params jsonb, headers jsonb, timeout_milliseconds integer) TO supabase_functions_admin, postgres, anon, authenticated, service_role;
    END IF;
  END IF;
END;
$$;


ALTER FUNCTION extensions.grant_pg_net_access() OWNER TO supabase_admin;

--
-- Name: FUNCTION grant_pg_net_access(); Type: COMMENT; Schema: extensions; Owner: supabase_admin
--

COMMENT ON FUNCTION extensions.grant_pg_net_access() IS 'Grants access to pg_net';


--
-- Name: pgrst_ddl_watch(); Type: FUNCTION; Schema: extensions; Owner: supabase_admin
--

CREATE FUNCTION extensions.pgrst_ddl_watch() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN SELECT * FROM pg_event_trigger_ddl_commands()
  LOOP
    IF cmd.command_tag IN (
      'CREATE SCHEMA', 'ALTER SCHEMA'
    , 'CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO', 'ALTER TABLE'
    , 'CREATE FOREIGN TABLE', 'ALTER FOREIGN TABLE'
    , 'CREATE VIEW', 'ALTER VIEW'
    , 'CREATE MATERIALIZED VIEW', 'ALTER MATERIALIZED VIEW'
    , 'CREATE FUNCTION', 'ALTER FUNCTION'
    , 'CREATE TRIGGER'
    , 'CREATE TYPE', 'ALTER TYPE'
    , 'CREATE RULE'
    , 'COMMENT'
    )
    -- don't notify in case of CREATE TEMP table or other objects created on pg_temp
    AND cmd.schema_name is distinct from 'pg_temp'
    THEN
      NOTIFY pgrst, 'reload schema';
    END IF;
  END LOOP;
END; $$;


ALTER FUNCTION extensions.pgrst_ddl_watch() OWNER TO supabase_admin;

--
-- Name: pgrst_drop_watch(); Type: FUNCTION; Schema: extensions; Owner: supabase_admin
--

CREATE FUNCTION extensions.pgrst_drop_watch() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE
  obj record;
BEGIN
  FOR obj IN SELECT * FROM pg_event_trigger_dropped_objects()
  LOOP
    IF obj.object_type IN (
      'schema'
    , 'table'
    , 'foreign table'
    , 'view'
    , 'materialized view'
    , 'function'
    , 'trigger'
    , 'type'
    , 'rule'
    )
    AND obj.is_temporary IS false -- no pg_temp objects
    THEN
      NOTIFY pgrst, 'reload schema';
    END IF;
  END LOOP;
END; $$;


ALTER FUNCTION extensions.pgrst_drop_watch() OWNER TO supabase_admin;

--
-- Name: set_graphql_placeholder(); Type: FUNCTION; Schema: extensions; Owner: supabase_admin
--

CREATE FUNCTION extensions.set_graphql_placeholder() RETURNS event_trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $_$
    DECLARE
    graphql_is_dropped bool;
    BEGIN
    graphql_is_dropped = (
        SELECT ev.schema_name = 'graphql_public'
        FROM pg_event_trigger_dropped_objects() AS ev
        WHERE ev.schema_name = 'graphql_public'
    );

    IF graphql_is_dropped
    THEN
        create or replace function graphql_public.graphql(
            "operationName" text default null,
            query text default null,
            variables jsonb default null,
            extensions jsonb default null
        )
            returns jsonb
            language plpgsql
            set search_path to ''
        as $$
            DECLARE
                server_version float;
            BEGIN
                server_version = (SELECT (SPLIT_PART((select version()), ' ', 2))::float);

                IF server_version >= 14 THEN
                    RETURN jsonb_build_object(
                        'errors', jsonb_build_array(
                            jsonb_build_object(
                                'message', 'pg_graphql extension is not enabled.'
                            )
                        )
                    );
                ELSE
                    RETURN jsonb_build_object(
                        'errors', jsonb_build_array(
                            jsonb_build_object(
                                'message', 'pg_graphql is only available on projects running Postgres 14 onwards.'
                            )
                        )
                    );
                END IF;
            END;
        $$;
    END IF;

    END;
$_$;


ALTER FUNCTION extensions.set_graphql_placeholder() OWNER TO supabase_admin;

--
-- Name: FUNCTION set_graphql_placeholder(); Type: COMMENT; Schema: extensions; Owner: supabase_admin
--

COMMENT ON FUNCTION extensions.set_graphql_placeholder() IS 'Reintroduces placeholder function for graphql_public.graphql';


--
-- Name: graphql(text, text, jsonb, jsonb); Type: FUNCTION; Schema: graphql_public; Owner: supabase_admin
--

CREATE FUNCTION graphql_public.graphql("operationName" text DEFAULT NULL::text, query text DEFAULT NULL::text, variables jsonb DEFAULT NULL::jsonb, extensions jsonb DEFAULT NULL::jsonb) RETURNS jsonb
    LANGUAGE plpgsql
    AS $$
            DECLARE
                server_version float;
            BEGIN
                server_version = (SELECT (SPLIT_PART((select version()), ' ', 2))::float);

                IF server_version >= 14 THEN
                    RETURN jsonb_build_object(
                        'errors', jsonb_build_array(
                            jsonb_build_object(
                                'message', 'pg_graphql extension is not enabled.'
                            )
                        )
                    );
                ELSE
                    RETURN jsonb_build_object(
                        'errors', jsonb_build_array(
                            jsonb_build_object(
                                'message', 'pg_graphql is only available on projects running Postgres 14 onwards.'
                            )
                        )
                    );
                END IF;
            END;
        $$;


ALTER FUNCTION graphql_public.graphql("operationName" text, query text, variables jsonb, extensions jsonb) OWNER TO supabase_admin;

--
-- Name: get_auth(text); Type: FUNCTION; Schema: pgbouncer; Owner: supabase_admin
--

CREATE FUNCTION pgbouncer.get_auth(p_usename text) RETURNS TABLE(username text, password text)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
  BEGIN
      RAISE DEBUG 'PgBouncer auth request: %', p_usename;

      RETURN QUERY
      SELECT
          rolname::text,
          CASE WHEN rolvaliduntil < now()
              THEN null
              ELSE rolpassword::text
          END
      FROM pg_authid
      WHERE rolname=$1 and rolcanlogin;
  END;
  $_$;


ALTER FUNCTION pgbouncer.get_auth(p_usename text) OWNER TO supabase_admin;

--
-- Name: assign_therapeutic_order_batch(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.assign_therapeutic_order_batch() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_recipe_count integer;
  v_recipe_id uuid;
  v_recipe_name text;
  v_batch public.production_batches%rowtype;
  v_target_qty integer;
  v_revision integer;
  v_group_changed boolean := false;
begin
  if tg_op = 'INSERT'
     and upper(coalesce(new.status, '')) <> 'PENDING' then
    raise exception 'Y lệnh mới phải bắt đầu ở trạng thái chờ Bếp B1';
  end if;

  if tg_op = 'UPDATE'
     and old.status is distinct from new.status
     and current_setting('hnm.therapeutic_status_rpc', true) is distinct from 'on'
     and current_setting('hnm.therapeutic_delivery_rpc', true) is distinct from 'on' then
    raise exception 'Trạng thái y lệnh chỉ được chuyển qua quy trình Bếp B1';
  end if;

  if tg_op = 'UPDATE'
     and lower(coalesce(old.status, '')) = 'delivered'
     and lower(coalesce(new.status, '')) <> 'delivered' then
    raise exception 'Y lệnh đã giao không thể quay lại trạng thái trước';
  end if;

  if tg_op = 'UPDATE' and old.production_batch_id is not null then
    select * into v_batch
      from public.production_batches
     where batch_id = old.production_batch_id
     for update;
    if found
       and (v_batch.status <> 'PENDING' or coalesce(v_batch.delivered_qty, 0) > 0)
       and (
         old.order_date is distinct from new.order_date
         or old.meal_session is distinct from new.meal_session
         or old.diet_code is distinct from new.diet_code
         or lower(coalesce(new.status, '')) in ('cancelled', 'canceled')
       ) then
      raise exception 'Không thể đổi ngày, buổi, chế độ ăn hoặc hủy y lệnh sau khi mẻ bắt đầu';
    end if;
    if found and (v_batch.status <> 'PENDING' or coalesce(v_batch.delivered_qty, 0) > 0) then
      if new.production_batch_id is distinct from old.production_batch_id then
        raise exception 'Không thể đổi mẻ của y lệnh sau khi mẻ bắt đầu';
      end if;
      return new;
    end if;
  end if;

  if lower(coalesce(new.status, '')) = 'delivered'
     and current_setting('hnm.therapeutic_delivery_rpc', true) is distinct from 'on'
     and (tg_op = 'INSERT' or old.status is distinct from new.status) then
    raise exception 'Xác nhận giao suất lâm sàng phải đi qua cổng QA Bếp B1';
  end if;

  if new.order_date is null
     or nullif(new.meal_session, '') is null
     or nullif(new.diet_code, '') is null
     or lower(coalesce(new.status, '')) in ('cancelled', 'canceled') then
    new.production_batch_id := null;
    return new;
  end if;

  select count(*)
    into v_recipe_count
    from public.dishes dish
   where dish.status = 'ACTIVE'
     and (dish.dish_name = new.diet_code or dish.name = new.diet_code);

  if v_recipe_count <> 1 then
    new.production_batch_id := null;
    return new;
  end if;

  select dish.id, coalesce(nullif(dish.dish_name, ''), dish.name)
    into v_recipe_id, v_recipe_name
    from public.dishes dish
   where dish.status = 'ACTIVE'
     and (dish.dish_name = new.diet_code or dish.name = new.diet_code)
   limit 1;

  if tg_op = 'UPDATE' then
    v_group_changed := old.order_date is distinct from new.order_date
      or old.meal_session is distinct from new.meal_session
      or old.diet_code is distinct from new.diet_code;
    if old.production_batch_id is not null
       and not v_group_changed
       and old.production_batch_id = new.production_batch_id then
      select * into v_batch
        from public.production_batches
       where batch_id = old.production_batch_id;
      if found and (v_batch.status <> 'PENDING' or coalesce(v_batch.delivered_qty, 0) > 0) then
        if v_batch.therapeutic_recipe_id is distinct from v_recipe_id then
          raise exception 'Không thể đổi công thức của mẻ lâm sàng đã bắt đầu';
        end if;
        return new;
      end if;
    end if;
  end if;

  perform pg_advisory_xact_lock(
    4,
    hashtext(new.order_date::text || '|' || new.meal_session || '|' || new.diet_code)
  );

  select * into v_batch
    from public.production_batches
   where batch_date = new.order_date
     and therapeutic_meal_session = new.meal_session
     and therapeutic_diet_code = new.diet_code
     and therapeutic_recipe_id is not null
     and status = 'PENDING'
   order by therapeutic_group_revision desc
   limit 1
   for update;

  if found then
    select count(*)::integer
      into v_target_qty
      from public.hnm_therapeutic_orders existing
     where existing.production_batch_id = v_batch.batch_id
       and existing.id is distinct from new.id
       and lower(coalesce(existing.status, '')) not in ('cancelled', 'canceled');

    if lower(coalesce(new.status, '')) not in ('cancelled', 'canceled') then
      v_target_qty := v_target_qty + 1;
    end if;

    if v_target_qty = 0 then
      update public.production_batches
         set status = 'CANCELLED',
             updated_at = now()
       where batch_id = v_batch.batch_id;
      new.production_batch_id := v_batch.batch_id;
      return new;
    end if;

    if v_batch.therapeutic_recipe_id is distinct from v_recipe_id then
      raise exception 'Tên chế độ ăn khớp nhiều công thức khác nhau trong mẻ';
    end if;

    update public.production_batches
       set target_qty = v_target_qty,
           quantity = v_target_qty,
           updated_at = now()
     where batch_id = v_batch.batch_id;
    new.production_batch_id := v_batch.batch_id;
    return new;
  end if;

  if lower(coalesce(new.status, '')) in ('cancelled', 'canceled') then
    new.production_batch_id := null;
    return new;
  end if;

  select coalesce(max(therapeutic_group_revision), 0) + 1
    into v_revision
    from public.production_batches
   where batch_date = new.order_date
     and therapeutic_meal_session = new.meal_session
     and therapeutic_diet_code = new.diet_code;

  insert into public.production_batches (
    dish_name,
    target_qty,
    quantity,
    status,
    batch_date,
    therapeutic_meal_session,
    therapeutic_diet_code,
    therapeutic_recipe_id,
    therapeutic_group_revision
  )
  values (
    v_recipe_name,
    1,
    1,
    'PENDING',
    new.order_date,
    new.meal_session,
    new.diet_code,
    v_recipe_id,
    v_revision
  )
  returning * into v_batch;

  new.production_batch_id := v_batch.batch_id;
  return new;
end;
$$;


ALTER FUNCTION public.assign_therapeutic_order_batch() OWNER TO postgres;

--
-- Name: create_supplier_payable_for_received_po(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.create_supplier_payable_for_received_po() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_supplier_id text;
  v_total numeric(14,2);
  v_contract_found boolean := false;
  v_history_found boolean := false;
  v_history_variance boolean := false;
  v_price_check_status text;
  v_check_details jsonb := '[]'::jsonb;
  v_item record;
  v_contract_price numeric;
  v_history_price numeric;
begin
  if new.status not in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED')
    or old.status in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED') then
    return new;
  end if;

  v_supplier_id := to_jsonb(new)->>'supplier_id';

  select coalesce(sum(qty * coalesce(unit_cost, 0)), 0)
  into v_total
  from public.inventory_batches
  where source_po_id = new.po_id;

  if v_total <= 0 then
    raise exception 'Đơn mua hàng không có chi tiết hoặc tổng giá trị không hợp lệ';
  end if;

  for v_item in
    select ingredient_id, unit_price
    from public.purchase_order_details
    where po_id = new.po_id
  loop
    select contract_unit_price
    into v_contract_price
    from public.confidential_supplier_contracts
    where supplier_id = v_supplier_id
      and ingredient_id = v_item.ingredient_id::text
      and is_active
      and effective_from <= coalesce(nullif(to_jsonb(new)->>'order_date', '')::date, current_date)
      and (effective_to is null or effective_to >= coalesce(nullif(to_jsonb(new)->>'order_date', '')::date, current_date))
    order by effective_from desc, created_at desc
    limit 1;

    if v_contract_price is not null then
      v_contract_found := true;
    end if;

    select sp.price
    into v_history_price
    from public.supplier_prices sp
    join public.ingredients i
      on i.ingredient_id::text = v_item.ingredient_id::text
    where sp.supplier_id::text = v_supplier_id
      and sp.ingredient_key in (
        v_item.ingredient_id::text,
        coalesce(to_jsonb(i)->>'ingredient_code', '')
      )
      and sp.effective_date <= coalesce(nullif(to_jsonb(new)->>'order_date', '')::date, current_date)
    order by sp.effective_date desc
    limit 1;

    if v_history_price is not null then
      v_history_found := true;
      if abs(v_item.unit_price - v_history_price) > 0.01 then
        v_history_variance := true;
      end if;
    end if;

    v_check_details := v_check_details || jsonb_build_array(jsonb_build_object(
      'ingredient_id', v_item.ingredient_id,
      'po_unit_price', v_item.unit_price,
      'contract_unit_price', v_contract_price,
      'history_unit_price', v_history_price,
      'contract_matched', v_contract_price is not null
        and abs(v_item.unit_price - v_contract_price) <= 0.01,
      'history_matched', v_history_price is not null
        and abs(v_item.unit_price - v_history_price) <= 0.01
    ));
  end loop;

  v_price_check_status := case
    when v_history_variance then 'HISTORY_VARIANCE'
    when v_contract_found then 'VERIFIED'
    when v_history_found then 'VERIFIED'
    else 'NO_CONTRACT'
  end;

  insert into public.supplier_payables (
    po_id, supplier_id, amount, price_check_status, price_check_details
  ) values (
    new.po_id, v_supplier_id, v_total, v_price_check_status, v_check_details
  )
  on conflict (po_id) do nothing;

  return new;
end;
$$;


ALTER FUNCTION public.create_supplier_payable_for_received_po() OWNER TO postgres;

--
-- Name: enforce_batch_delivery_qa(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.enforce_batch_delivery_qa() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  ccp_passed boolean;
  three_step_count integer;
  has_override boolean;
begin
  if new.status = 'DELIVERED' and old.status is distinct from new.status then
    select latest.is_compliant
      into ccp_passed
      from public.production_batches batch
      left join lateral (
        select log.is_compliant
        from public.hnm_ccp_logs log
        where log.production_batch_id = batch.batch_id
          and log.checkpoint_name = 'Nhiệt độ tâm thức ăn (Nấu chín)'
          and log.created_at >= batch.created_at
        order by log.created_at desc
        limit 1
      ) latest on true
     where batch.batch_id = new.batch_id;

    with latest_by_step as (
      select distinct on (step_type) step_type, status, expiry_time
      from public.hnm_three_step_inspections
      where production_batch_id = new.batch_id
      order by step_type, created_at desc
    )
    select count(*) into three_step_count
      from latest_by_step
     where status = 'Storing'
       and expiry_time > now();

    if not coalesce(ccp_passed, false) then
      select exists (
        select 1 from public.ccp_soft_gate_overrides
        where batch_id = new.batch_id
          and gate_type = 'CCP_TEMPERATURE'
          and expires_at > now()
          and consumed_at is null
      ) into has_override;
      if has_override then
        update public.ccp_soft_gate_overrides
           set consumed_at = now()
         where override_id = (
           select override_id from public.ccp_soft_gate_overrides
           where batch_id = new.batch_id
             and gate_type = 'CCP_TEMPERATURE'
             and expires_at > now()
             and consumed_at is null
           order by created_at desc
           limit 1
         );
      else
        raise exception 'DỪNG - BÁO NGAY - GHI LẠI: Mẻ sản xuất chưa có nhật ký CCP đạt';
      end if;
    end if;
    if coalesce(three_step_count, 0) < 3 then
      select exists (
        select 1 from public.ccp_soft_gate_overrides
        where batch_id = new.batch_id
          and gate_type = 'THREE_STEP_CHECK'
          and expires_at > now()
          and consumed_at is null
      ) into has_override;
      if has_override then
        update public.ccp_soft_gate_overrides
           set consumed_at = now()
         where override_id = (
           select override_id from public.ccp_soft_gate_overrides
           where batch_id = new.batch_id
             and gate_type = 'THREE_STEP_CHECK'
             and expires_at > now()
             and consumed_at is null
           order by created_at desc
           limit 1
         );
      else
        raise exception 'DỪNG - BÁO NGAY - GHI LẠI: Mẻ sản xuất chưa hoàn tất Kiểm thực 3 bước';
      end if;
    end if;
  end if;
  return new;
end;
$$;


ALTER FUNCTION public.enforce_batch_delivery_qa() OWNER TO postgres;

--
-- Name: ensure_waste_product(text, text, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.ensure_waste_product(selected_name text, selected_unit text DEFAULT 'sp'::text, selected_price numeric DEFAULT 0) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  resolved_product_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;

  if nullif(btrim(coalesce(selected_name, '')), '') is null then
    raise exception 'Tên mặt hàng không được để trống';
  end if;

  select p.product_id
    into resolved_product_id
  from public.products p
  where lower(btrim(coalesce(p.name, p.product_name, ''))) = lower(btrim(selected_name))
  limit 1;

  if resolved_product_id is null then
    begin
      insert into public.products (name, product_name, unit, price, product_price)
      values (
        selected_name,
        selected_name,
        coalesce(nullif(selected_unit, ''), 'sp'),
        coalesce(selected_price, 0),
        coalesce(selected_price, 0)
      )
      returning product_id into resolved_product_id;
    exception when unique_violation then
      select p.product_id
        into resolved_product_id
      from public.products p
      where lower(btrim(coalesce(p.name, p.product_name, ''))) = lower(btrim(selected_name))
      limit 1;
    end;
  end if;

  return resolved_product_id;
end;
$$;


ALTER FUNCTION public.ensure_waste_product(selected_name text, selected_unit text, selected_price numeric) OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: hnm_food_safety_incident_updates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_food_safety_incident_updates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    incident_id uuid NOT NULL,
    note text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


ALTER TABLE public.hnm_food_safety_incident_updates OWNER TO postgres;

--
-- Name: fn_add_food_safety_update(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_add_food_safety_update(p_key uuid, p_incident uuid, p_note text) RETURNS public.hnm_food_safety_incident_updates
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_food_safety_incident_updates; state text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CHEF','QA','WAREHOUSE') then raise exception 'Không có quyền cập nhật sự cố ATTP'; end if;
  if p_key is null or p_incident is null or nullif(btrim(p_note),'') is null then raise exception 'Nhập nội dung diễn biến'; end if;
  perform pg_advisory_xact_lock(26,hashtext(p_key::text));
  select * into item from public.hnm_food_safety_incident_updates where idempotency_key=p_key;
  if found then
    if item.incident_id <> p_incident or item.note <> btrim(p_note) or item.created_by <> auth.uid() then raise exception 'Khóa chống trùng đã được dùng cho diễn biến khác'; end if;
    return item;
  end if;
  select status into state from public.hnm_food_safety_incidents where id=p_incident for update;
  if state is distinct from 'EMERGENCY_ACTIVE' then raise exception 'Sự cố không tồn tại hoặc không còn khẩn cấp'; end if;
  insert into public.hnm_food_safety_incident_updates(idempotency_key,incident_id,note,created_by) values(p_key,p_incident,btrim(p_note),auth.uid()) returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_add_food_safety_update(p_key uuid, p_incident uuid, p_note text) OWNER TO postgres;

--
-- Name: hnm_training_catalog; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_training_catalog (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    kind text NOT NULL,
    code text NOT NULL,
    title text NOT NULL,
    description text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    revision integer DEFAULT 1 NOT NULL,
    archived_at timestamp with time zone,
    CONSTRAINT hnm_training_catalog_code_check CHECK (((char_length(btrim(code)) >= 1) AND (char_length(btrim(code)) <= 50))),
    CONSTRAINT hnm_training_catalog_description_check CHECK (((char_length(btrim(description)) >= 1) AND (char_length(btrim(description)) <= 4000))),
    CONSTRAINT hnm_training_catalog_kind_check CHECK ((kind = ANY (ARRAY['SCENARIO'::text, 'POSTER'::text]))),
    CONSTRAINT hnm_training_catalog_title_check CHECK (((char_length(btrim(title)) >= 1) AND (char_length(btrim(title)) <= 200)))
);


ALTER TABLE public.hnm_training_catalog OWNER TO postgres;

--
-- Name: fn_add_training_catalog(uuid, text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_add_training_catalog(p_key uuid, p_kind text, p_code text, p_title text, p_description text) RETURNS public.hnm_training_catalog
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_training_catalog;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ ADMIN hoặc QA được quản lý danh mục đào tạo'; end if;
  if p_key is null or p_kind is null or p_kind not in ('SCENARIO','POSTER') or p_code is null or p_title is null or p_description is null
    or char_length(btrim(p_code)) not between 1 and 50 or char_length(btrim(p_title)) not between 1 and 200
    or char_length(btrim(p_description)) not between 1 and 4000 then raise exception 'Danh mục cần loại, mã, tên và nội dung hợp lệ'; end if;
  perform pg_advisory_xact_lock(30,hashtext(p_key::text));
  select * into item from public.hnm_training_catalog where idempotency_key = p_key;
  if found then
    if item.created_by <> auth.uid() or item.kind <> p_kind or item.code <> btrim(p_code) or item.title <> btrim(p_title) or item.description <> btrim(p_description) then raise exception 'Khóa chống trùng đã được dùng cho dữ liệu khác'; end if;
    return item;
  end if;
  if exists (select 1 from public.hnm_training_catalog where kind = p_kind and code = btrim(p_code)) then raise exception 'Mã danh mục đã tồn tại'; end if;
  insert into public.hnm_training_catalog(idempotency_key,kind,code,title,description,created_by)
    values(p_key,p_kind,btrim(p_code),btrim(p_title),btrim(p_description),auth.uid()) returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_add_training_catalog(p_key uuid, p_kind text, p_code text, p_title text, p_description text) OWNER TO postgres;

--
-- Name: hnm_csat_actions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_csat_actions (
    survey_id uuid NOT NULL,
    state integer DEFAULT 1 NOT NULL,
    updated_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    updated_by uuid NOT NULL,
    CONSTRAINT hnm_csat_actions_state_check CHECK (((state >= 1) AND (state <= 5)))
);


ALTER TABLE public.hnm_csat_actions OWNER TO postgres;

--
-- Name: fn_advance_csat_action(uuid, integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_advance_csat_action(p_survey uuid, p_expected integer) RETURNS public.hnm_csat_actions
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_csat_actions;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Không có quyền cập nhật cải tiến CSAT'; end if;
  select * into item from public.hnm_csat_actions where survey_id=p_survey for update;
  if not found or p_expected is null or item.state <> p_expected or item.state >= 5 then raise exception 'Trạng thái CSAT đã thay đổi hoặc không thể chuyển tiếp'; end if;
  update public.hnm_csat_actions set state=state+1,updated_by=auth.uid(),updated_at=clock_timestamp() where survey_id=p_survey returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_advance_csat_action(p_survey uuid, p_expected integer) OWNER TO postgres;

--
-- Name: fn_approve_dish_bom(uuid, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_approve_dish_bom(p_bom_id uuid, p_idempotency_key uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  actor uuid := auth.uid();
  bom public.dish_bom_versions%rowtype;
  existing public.dish_bom_versions%rowtype;
  ingredient record;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền duyệt BOM';
  end if;
  if p_bom_id is null or p_idempotency_key is null then
    raise exception 'Thông tin duyệt BOM không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(72, hashtext(p_idempotency_key::text));
  select * into existing from public.dish_bom_versions where approval_key = p_idempotency_key;
  if found then
    if existing.id is distinct from p_bom_id or existing.approved_by is distinct from actor then
      raise exception 'Idempotency key đã được dùng cho lần duyệt khác';
    end if;
    return existing.id;
  end if;
  select * into bom from public.dish_bom_versions where id = p_bom_id;
  if not found then raise exception 'BOM không tồn tại'; end if;
  perform 1 from public.dishes where id = bom.dish_id for update;
  select * into bom from public.dish_bom_versions where id = p_bom_id for update;
  if bom.status <> 'DRAFT' then raise exception 'Chỉ được duyệt BOM nháp'; end if;
  if exists (select 1 from public.dish_bom_versions
             where dish_id = bom.dish_id and status = 'APPROVED' and version >= bom.version) then
    raise exception 'Không thể duyệt phiên bản cũ hơn phiên bản hiện hành';
  end if;
  if not exists (select 1 from public.dish_bom_items where bom_version_id = bom.id) then
    raise exception 'BOM không có nguyên liệu';
  end if;
  for ingredient in
    select i.ingredient_id, i.unit as bom_unit, g.unit as stock_unit
      from public.dish_bom_items i join public.ingredients g on g.ingredient_id = i.ingredient_id
     where i.bom_version_id = bom.id order by i.ingredient_id for share of g
  loop
    if ingredient.bom_unit is distinct from ingredient.stock_unit then
      raise exception 'Đơn vị kho đã thay đổi cho nguyên liệu %', ingredient.ingredient_id;
    end if;
  end loop;
  update public.dish_bom_versions set status = 'SUPERSEDED'
    where dish_id = bom.dish_id and status = 'APPROVED';
  update public.dish_bom_versions
    set status = 'APPROVED', approved_by = actor, approved_at = now(), approval_key = p_idempotency_key
    where id = bom.id;
  return bom.id;
end;
$$;


ALTER FUNCTION public.fn_approve_dish_bom(p_bom_id uuid, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: hnm_sop_provisional_approvals; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_sop_provisional_approvals (
    assessment_id uuid NOT NULL,
    approved_by uuid NOT NULL,
    approved_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


ALTER TABLE public.hnm_sop_provisional_approvals OWNER TO postgres;

--
-- Name: fn_approve_sop_provisional(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_approve_sop_provisional(p_assessment uuid) RETURNS public.hnm_sop_provisional_approvals
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_sop_provisional_approvals; assessment public.hnm_sop_assessments;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then
    raise exception 'Chỉ QA hoặc ADMIN được ghi nhận phê duyệt tạm';
  end if;
  select * into assessment from public.hnm_sop_assessments where id=p_assessment for update;
  if not found then raise exception 'Không tìm thấy sát hạch'; end if;
  if assessment.result <> 'PASSED' or assessment.knockout or assessment.correct_answers * 5 < assessment.total_questions * 4
    or array_position(assessment.practical_checklist,false) is not null then
    raise exception 'Không thể phê duyệt sát hạch không đạt';
  end if;
  select * into item from public.hnm_sop_provisional_approvals where assessment_id=p_assessment;
  if found then return item; end if;
  insert into public.hnm_sop_provisional_approvals(assessment_id,approved_by) values(p_assessment,auth.uid()) returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_approve_sop_provisional(p_assessment uuid) OWNER TO postgres;

--
-- Name: fn_approve_stocktake(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_approve_stocktake(p_session_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
    v_status text;
    v_line record;
    v_variance numeric;
BEGIN
    -- Chỉ ADMIN (Quản lý) mới được duyệt
    IF auth.uid() IS NULL OR coalesce(public.get_user_role(auth.uid()), '') NOT IN ('ADMIN') THEN
        RAISE EXCEPTION 'Chỉ ADMIN mới được phê duyệt phiếu kiểm kê';
    END IF;

    SELECT status INTO v_status FROM public.hnm_stocktake_sessions WHERE id = p_session_id FOR UPDATE;
    IF v_status != 'SUBMITTED' THEN 
        RAISE EXCEPTION 'Chỉ phiếu đã gửi duyệt mới được phê duyệt'; 
    END IF;

    -- Quét từng dòng để điều chỉnh tồn kho
    FOR v_line IN SELECT batch_id, system_qty, actual_qty FROM public.hnm_stocktake_lines WHERE session_id = p_session_id AND actual_qty IS NOT NULL LOOP
        v_variance := v_line.actual_qty - v_line.system_qty;
        
        IF v_variance != 0 THEN
            -- Cập nhật lại số lượng tồn kho của Lô
            UPDATE public.inventory_batches SET qty = v_line.actual_qty WHERE id = v_line.batch_id;
            
            -- Cập nhật tồn kho tổng của Nguyên liệu
            UPDATE public.ingredients i
            SET stock_quantity = stock_quantity + v_variance, updated_at = now()
            FROM public.inventory_batches b
            WHERE b.id = v_line.batch_id AND i.ingredient_id = b.ingredient_id;
        END IF;
    END LOOP;

    -- Chuyển trạng thái phiếu
    UPDATE public.hnm_stocktake_sessions 
    SET status = 'APPROVED', approved_by = auth.uid(), approved_at = now() 
    WHERE id = p_session_id;
END; $$;


ALTER FUNCTION public.fn_approve_stocktake(p_session_id uuid) OWNER TO postgres;

--
-- Name: fn_approve_stocktake_session(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_approve_stocktake_session(p_session_id uuid, p_idempotency_key uuid, p_reason text DEFAULT NULL::text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_role text;
  v_status text;
  v_existing_key uuid;
  v_line record;
  v_diff numeric;
BEGIN
  -- 3.1 Kiểm tra quyền: Chỉ TQL_DU_AN hoặc ADMIN
  v_role := public.get_user_role(auth.uid());
  IF v_role NOT IN ('TQL_DU_AN', 'ADMIN') THEN
    RAISE EXCEPTION 'Chỉ TQL_DU_AN hoặc ADMIN được phê duyệt kiểm kê. Quyền hiện tại: %', v_role;
  END IF;

  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Bắt buộc phải có idempotency_key để phê duyệt.';
  END IF;

  -- 3.2 Khóa dòng và kiểm tra trạng thái / Idempotency
  SELECT status, approval_idempotency_key INTO v_status, v_existing_key
  FROM public.hnm_stocktake_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Không tìm thấy phiếu kiểm kê: %', p_session_id;
  END IF;

  -- Nếu đã duyệt rồi, kiểm tra xem có đúng key cũ không (Idempotency)
  IF v_status = 'APPROVED' THEN
    IF v_existing_key = p_idempotency_key THEN
      RETURN; -- Thành công (Retry an toàn)
    ELSE
      RAISE EXCEPTION 'Phiếu đã được duyệt bởi một yêu cầu khác.';
    END IF;
  END IF;

  IF v_status != 'PENDING_APPROVAL' THEN
    RAISE EXCEPTION 'Phiếu không ở trạng thái chờ duyệt (Hiện tại: %).', v_status;
  END IF;

  -- 3.3 Thực hiện chốt kho (Cập nhật tồn kho thực tế)
  -- Duyệt qua các dòng kiểm kê để tạo bút toán điều chỉnh tồn kho
  FOR v_line IN 
    SELECT batch_id, system_qty, actual_qty FROM public.hnm_stocktake_lines WHERE session_id = p_session_id
  LOOP
    v_diff := coalesce(v_line.actual_qty, 0) - v_line.system_qty;
    
    IF v_diff != 0 THEN
      -- Cập nhật lại số lượng tồn kho trong bảng inventory_batches
      UPDATE public.inventory_batches
      SET qty = qty + v_diff
      WHERE id = v_line.batch_id;
      
      -- Ghi log điều chỉnh (nếu cần thiết, hoặc ghi vào audit_logs chung)
    END IF;
  END LOOP;

  -- 3.4 Cập nhật trạng thái phiếu
  UPDATE public.hnm_stocktake_sessions
  SET status = 'APPROVED',
      approval_idempotency_key = p_idempotency_key,
      approved_by = auth.uid(),
      approved_at = clock_timestamp()
  WHERE id = p_session_id;

  -- 3.5 Ghi Audit Log
  INSERT INTO public.hnm_stocktake_audit_logs (session_id, action, actor_id, details)
  VALUES (
    p_session_id, 
    'APPROVE', 
    auth.uid(), 
    jsonb_build_object(
      'idempotency_key', p_idempotency_key,
      'reason', p_reason,
      'role', v_role
    )
  );

END;
$$;


ALTER FUNCTION public.fn_approve_stocktake_session(p_session_id uuid, p_idempotency_key uuid, p_reason text) OWNER TO postgres;

--
-- Name: hnm_food_safety_incidents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_food_safety_incidents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    incident_type text NOT NULL,
    location text NOT NULL,
    description text NOT NULL,
    detected_at timestamp with time zone NOT NULL,
    reported_at timestamp with time zone NOT NULL,
    reported_by uuid NOT NULL,
    status text NOT NULL,
    initial_late boolean NOT NULL,
    rca_required boolean NOT NULL,
    rca_text text,
    rca_submitted_at timestamp with time zone,
    rca_submitted_by uuid,
    archived_at timestamp with time zone,
    archived_by uuid,
    CONSTRAINT hnm_food_safety_incidents_check CHECK ((reported_at >= detected_at)),
    CONSTRAINT hnm_food_safety_incidents_incident_type_check CHECK ((incident_type = ANY (ARRAY['SPOILED_FOOD'::text, 'DAMAGED_PACKAGING'::text, 'OTHER'::text]))),
    CONSTRAINT hnm_food_safety_incidents_status_check CHECK ((status = ANY (ARRAY['EMERGENCY_ACTIVE'::text, 'CLOSED'::text])))
);


ALTER TABLE public.hnm_food_safety_incidents OWNER TO postgres;

--
-- Name: fn_archive_food_safety_incident(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_archive_food_safety_incident(p_id uuid) RETURNS public.hnm_food_safety_incidents
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_food_safety_incidents;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được lưu trữ sự cố ATTP';
  end if;
  select * into item from public.hnm_food_safety_incidents where id = p_id for update;
  if not found then raise exception 'Không tìm thấy sự cố ATTP'; end if;
  if item.status <> 'CLOSED' then raise exception 'Chỉ lưu trữ sự cố đã kết thúc'; end if;
  if item.archived_at is null then
    update public.hnm_food_safety_incidents set archived_at = clock_timestamp(), archived_by = auth.uid()
      where id = p_id returning * into item;
  end if;
  return item;
end $$;


ALTER FUNCTION public.fn_archive_food_safety_incident(p_id uuid) OWNER TO postgres;

--
-- Name: hnm_sop_assessments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_sop_assessments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    staff_code text NOT NULL,
    assessed_by uuid NOT NULL,
    total_questions integer NOT NULL,
    correct_answers integer NOT NULL,
    practical_checklist boolean[] NOT NULL,
    knockout boolean NOT NULL,
    result text NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    archived_at timestamp with time zone,
    archived_by uuid,
    CONSTRAINT hnm_sop_assessments_check CHECK (((correct_answers >= 0) AND (correct_answers <= total_questions))),
    CONSTRAINT hnm_sop_assessments_practical_checklist_check CHECK (((array_ndims(practical_checklist) = 1) AND (array_length(practical_checklist, 1) = 6) AND (array_position(practical_checklist, NULL::boolean) IS NULL))),
    CONSTRAINT hnm_sop_assessments_result_check CHECK ((result = ANY (ARRAY['PASSED'::text, 'FAILED'::text]))),
    CONSTRAINT hnm_sop_assessments_total_questions_check CHECK (((total_questions >= 15) AND (total_questions <= 20)))
);


ALTER TABLE public.hnm_sop_assessments OWNER TO postgres;

--
-- Name: fn_archive_sop_assessment(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_archive_sop_assessment(p_id uuid) RETURNS public.hnm_sop_assessments
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_sop_assessments;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được lưu trữ sát hạch SOP';
  end if;
  select * into item from public.hnm_sop_assessments where id = p_id for update;
  if not found then raise exception 'Không tìm thấy sát hạch SOP'; end if;
  if item.archived_at is null then
    update public.hnm_sop_assessments set archived_at = clock_timestamp(), archived_by = auth.uid()
      where id = p_id returning * into item;
  end if;
  return item;
end $$;


ALTER FUNCTION public.fn_archive_sop_assessment(p_id uuid) OWNER TO postgres;

--
-- Name: waste_records; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.waste_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    item_type text NOT NULL,
    product_id uuid NOT NULL,
    quantity numeric(14,3) NOT NULL,
    unit text DEFAULT 'kg'::text NOT NULL,
    reason_category text NOT NULL,
    estimated_loss_value numeric(14,2) DEFAULT 0,
    record_date date DEFAULT CURRENT_DATE NOT NULL,
    created_by uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    archived_at timestamp with time zone,
    revision integer DEFAULT 1 NOT NULL,
    CONSTRAINT waste_records_quantity_check CHECK ((quantity > (0)::numeric))
);


ALTER TABLE public.waste_records OWNER TO postgres;

--
-- Name: fn_archive_waste(uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_archive_waste(p_id uuid, p_reason text) RETURNS public.waste_records
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.waste_records; previous public.hnm_waste_archive_log;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','CHEF','QA') then
    raise exception 'Không có quyền lưu trữ hao hụt';
  end if;
  if p_id is null or p_reason is null or length(btrim(p_reason)) not between 1 and 2000 then
    raise exception 'Cần mã hao hụt và lý do lưu trữ hợp lệ';
  end if;
  select * into item from public.waste_records where id = p_id for update;
  if not found then raise exception 'Không tìm thấy bản ghi hao hụt'; end if;
  if item.archived_at is not null then
    select * into previous from public.hnm_waste_archive_log where waste_id = p_id;
    if not found or previous.archived_by is distinct from auth.uid() or previous.reason is distinct from btrim(p_reason) then
      raise exception 'Hao hụt đã được lưu trữ với yêu cầu khác';
    end if;
    return item;
  end if;
  update public.waste_records set archived_at = clock_timestamp() where id = p_id returning * into item;
  insert into public.hnm_waste_archive_log(waste_id,archived_by,reason,archived_at)
    values(p_id,auth.uid(),btrim(p_reason),item.archived_at);
  return item;
end $$;


ALTER FUNCTION public.fn_archive_waste(p_id uuid, p_reason text) OWNER TO postgres;

--
-- Name: hnm_storage_incident_assignments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_storage_incident_assignments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    incident_id uuid NOT NULL,
    staff_code text NOT NULL,
    assigned_by uuid NOT NULL,
    assigned_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


ALTER TABLE public.hnm_storage_incident_assignments OWNER TO postgres;

--
-- Name: fn_assign_storage_incident(uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_assign_storage_incident(p_key uuid, p_incident uuid, p_staff_code text) RETURNS public.hnm_storage_incident_assignments
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_storage_incident_assignments;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA','WAREHOUSE') then
    raise exception 'Không có quyền phân công sự cố kho';
  end if;
  if p_key is null or p_incident is null or nullif(btrim(p_staff_code),'') is null then raise exception 'Chọn sự cố và nhân sự xử lý'; end if;
  perform pg_advisory_xact_lock(23, hashtext(p_key::text));
  select * into item from public.hnm_storage_incident_assignments where idempotency_key = p_key;
  if found then
    if item.incident_id <> p_incident or item.staff_code <> btrim(p_staff_code) or item.assigned_by <> auth.uid() then raise exception 'Khóa chống trùng đã được dùng cho phân công khác'; end if;
    return item;
  end if;
  if not exists (select 1 from public.hnm_storage_incidents where id = p_incident) then raise exception 'Không tìm thấy sự cố kho'; end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff_code)) then raise exception 'Không tìm thấy nhân sự'; end if;
  insert into public.hnm_storage_incident_assignments(idempotency_key, incident_id, staff_code, assigned_by)
  values(p_key, p_incident, btrim(p_staff_code), auth.uid()) returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_assign_storage_incident(p_key uuid, p_incident uuid, p_staff_code text) OWNER TO postgres;

--
-- Name: fn_calculate_monthly_payroll(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_calculate_monthly_payroll(p_month_year text) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $_$
declare
  v_count integer := 0;
begin
  if coalesce(p_month_year, '') !~ '^\d{4}-\d{2}$' then
    raise exception 'Month year must use YYYY-MM format';
  end if;

  insert into public.hnm_payrolls (
    staff_id, month_year, work_days, early_leave_count,
    base_salary, actual_salary, allowance, insurance, advance, penalty,
    net_salary, total_salary, status
  )
  select
    staff.id,
    p_month_year,
    coalesce(att.work_days, 0),
    coalesce(att.late_count, 0),
    scale.base_salary,
    scale.base_salary / 26 * coalesce(att.work_days, 0),
    scale.allowance,
    scale.base_salary * scale.insurance_rate / 100,
    0,
    coalesce(att.late_count, 0) * 50000,
    greatest(
      scale.base_salary / 26 * coalesce(att.work_days, 0)
      + scale.allowance
      - scale.base_salary * scale.insurance_rate / 100
      - coalesce(att.late_count, 0) * 50000,
      0
    ),
    greatest(
      scale.base_salary / 26 * coalesce(att.work_days, 0)
      + scale.allowance
      - scale.base_salary * scale.insurance_rate / 100
      - coalesce(att.late_count, 0) * 50000,
      0
    ),
    'DRAFT'
  from public.hnm_staff_profiles staff
  left join lateral (
    select
      count(distinct attendance.work_date)::numeric as work_days,
      count(*) filter (where attendance.status = 'LATE') as late_count
    from public.hnm_attendance attendance
    where attendance.staff_id = staff.id
      and attendance.work_date >= (p_month_year || '-01')::date
      and attendance.work_date < ((p_month_year || '-01')::date + interval '1 month')::date
  ) att on true
  left join lateral (
    select salary.*
    from public.hnm_salary_scales salary
    where salary.job_title = staff.job_title
    order by salary.updated_at desc nulls last, salary.created_at desc nulls last
    limit 1
  ) scale on true
  where staff.status = 'Active'
    and scale.id is not null
  on conflict (staff_id, month_year) do update set
    work_days = excluded.work_days,
    early_leave_count = excluded.early_leave_count,
    base_salary = excluded.base_salary,
    actual_salary = excluded.actual_salary,
    allowance = excluded.allowance,
    insurance = excluded.insurance,
    advance = excluded.advance,
    penalty = excluded.penalty,
    net_salary = excluded.net_salary,
    total_salary = excluded.total_salary,
    created_at = public.hnm_payrolls.created_at;

  get diagnostics v_count = row_count;
  return v_count;
end;
$_$;


ALTER FUNCTION public.fn_calculate_monthly_payroll(p_month_year text) OWNER TO postgres;

--
-- Name: fn_can_manage_supplier_prices(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_can_manage_supplier_prices() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select auth.uid() is not null and exists (
    select 1 from public.hnm_supplier_price_positions
    where user_id = auth.uid() and position_code in ('TQL_DU_AN','KE_TOAN_DU_AN')
  );
$$;


ALTER FUNCTION public.fn_can_manage_supplier_prices() OWNER TO postgres;

--
-- Name: fn_canteen_pos_summary(date, smallint); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_canteen_pos_summary(p_date date, p_floor smallint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
      declare revenue numeric; n bigint; unassigned bigint; invalid_count bigint;
      begin
        if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CASHIER','FINANCE') then
          raise exception 'Không có quyền xem doanh thu đối soát POS';
        end if;
        if p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4) then raise exception 'Ngày hoặc tầng đối soát không hợp lệ'; end if;
        select count(*), coalesce(sum(total_gross_amount),0), count(*) filter (where total_gross_amount is null or total_gross_amount < 0)
          into n,revenue,invalid_count from public.sales_transactions
          where status='COMPLETED' and floor=p_floor
            and created_at >= ((p_date + time '11:00') at time zone 'Asia/Ho_Chi_Minh')
            and created_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
        if invalid_count > 0 then raise exception 'Doanh thu POS có giao dịch thiếu hoặc sai số tiền'; end if;
        select count(*) into unassigned from public.sales_transactions
          where status='COMPLETED' and floor is null
            and created_at >= ((p_date + time '11:00') at time zone 'Asia/Ho_Chi_Minh')
            and created_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
        return jsonb_build_object('revenue',revenue::text,'transaction_count',n,'unassigned_count',unassigned);
      end $$;


ALTER FUNCTION public.fn_canteen_pos_summary(p_date date, p_floor smallint) OWNER TO postgres;

--
-- Name: hnm_management_reports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_management_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    kind text NOT NULL,
    payload jsonb NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    archived_at timestamp with time zone,
    CONSTRAINT hnm_management_reports_kind_check CHECK ((kind = ANY (ARRAY['WEEKLY'::text, 'AI'::text])))
);


ALTER TABLE public.hnm_management_reports OWNER TO postgres;

--
-- Name: fn_change_management_report(uuid, uuid, text, jsonb, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_change_management_report(p_key uuid, p_id uuid, p_action text, p_payload jsonb, p_reason text) RETURNS public.hnm_management_reports
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare old_report public.hnm_management_reports; result public.hnm_management_reports;
  previous public.hnm_management_report_changes;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được điều chỉnh báo cáo quản trị';
  end if;
  if p_key is null or p_id is null or p_action is null or p_action not in ('REVISE','ARCHIVE')
    or p_reason is null or length(btrim(p_reason)) not between 1 and 2000
    or (p_action = 'REVISE' and jsonb_typeof(p_payload) is distinct from 'object')
    or (p_action = 'ARCHIVE' and p_payload is not null) then
    raise exception 'Yêu cầu điều chỉnh báo cáo không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(34, hashtext(p_key::text));
  select * into previous from public.hnm_management_report_changes where idempotency_key = p_key;
  if found then
    if previous.created_by is distinct from auth.uid() or previous.original_id is distinct from p_id
      or previous.action is distinct from p_action or previous.request_payload is distinct from p_payload
      or previous.reason is distinct from btrim(p_reason) then
      raise exception 'Khóa chống trùng đã được dùng cho yêu cầu khác';
    end if;
    select * into result from public.hnm_management_reports where id = coalesce(previous.replacement_id, previous.original_id);
    return result;
  end if;
  select * into old_report from public.hnm_management_reports where id = p_id for update;
  if not found or old_report.archived_at is not null then
    raise exception 'Báo cáo không tồn tại hoặc đã được lưu trữ; tải lại danh sách';
  end if;
  if p_action = 'REVISE' then
    perform pg_advisory_xact_lock(33, hashtext(p_key::text));
    if exists (select 1 from public.hnm_management_reports where idempotency_key = p_key) then
      raise exception 'Khóa chống trùng đã được dùng cho báo cáo khác';
    end if;
    result := public.fn_record_management_report(p_key, old_report.kind, p_payload);
    if result.id = old_report.id then raise exception 'Phiên bản mới không hợp lệ'; end if;
  end if;
  update public.hnm_management_reports set archived_at = clock_timestamp() where id = p_id returning * into old_report;
  insert into public.hnm_management_report_changes(idempotency_key,original_id,replacement_id,action,request_payload,reason,created_by)
    values(p_key,p_id,case when p_action = 'REVISE' then result.id else null end,p_action,p_payload,btrim(p_reason),auth.uid());
  if p_action = 'ARCHIVE' then return old_report; end if;
  return result;
end $$;


ALTER FUNCTION public.fn_change_management_report(p_key uuid, p_id uuid, p_action text, p_payload jsonb, p_reason text) OWNER TO postgres;

--
-- Name: fn_close_daily_pl(date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_close_daily_pl(p_date date) RETURNS json
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_gross_revenue decimal := 0;
  v_net_revenue decimal := 0;
  v_food_cost decimal := 0;
  v_labor_cost decimal := 0;
  v_utility_cost decimal := 5000000;
  v_depreciation decimal := 1850000;
  v_total_cost decimal := 0;
  v_net_profit decimal := 0;
  v_food_cost_rate decimal := 0;
  v_month_text text := to_char(p_date, 'YYYY-MM');
  v_days_in_month integer := extract(day from (date_trunc('month', p_date) + interval '1 month - 1 day'))::integer;
begin
  select coalesce(sum(total_gross_amount), 0)
  into v_gross_revenue
  from public.sales_transactions
  where status = 'COMPLETED'
    and created_at::date = p_date;

  v_net_revenue := v_gross_revenue;

  select coalesce(sum(total_value), 0) + coalesce(sum(estimated_cost), 0)
  into v_food_cost
  from public.production_batches
  where batch_date = p_date;

  select coalesce(sum(
    case
      when coalesce(net_salary, 0) > 0 then net_salary
      else coalesce(total_salary, 0)
    end
  ), 0) / v_days_in_month
  into v_labor_cost
  from public.hnm_payrolls
  where month_year = v_month_text
    and lower(coalesce(status, '')) <> 'cancelled';

  if v_food_cost = 0 and v_net_revenue > 0 then
    v_food_cost := v_net_revenue * 0.49;
    v_food_cost_rate := 49;
  else
    if v_net_revenue > 0 then
      v_food_cost_rate := v_food_cost / v_net_revenue * 100;
    end if;
  end if;

  v_total_cost := v_food_cost + v_labor_cost + v_utility_cost + v_depreciation;
  v_net_profit := v_net_revenue - v_total_cost;

  return json_build_object(
    'date', p_date,
    'gross_revenue', v_gross_revenue,
    'net_revenue', v_net_revenue,
    'food_cost', v_food_cost,
    'food_cost_rate', v_food_cost_rate,
    'labor_cost', v_labor_cost,
    'utility_cost', v_utility_cost,
    'depreciation', v_depreciation,
    'total_cost', v_total_cost,
    'net_profit', v_net_profit
  );
end;
$$;


ALTER FUNCTION public.fn_close_daily_pl(p_date date) OWNER TO postgres;

--
-- Name: fn_close_food_safety_incident(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_close_food_safety_incident(p_incident uuid) RETURNS public.hnm_food_safety_incidents
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_food_safety_incidents;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ QA hoặc ADMIN được kết thúc sự cố'; end if;
  select * into item from public.hnm_food_safety_incidents where id=p_incident for update;
  if not found then raise exception 'Không tìm thấy sự cố'; end if;
  if item.status = 'CLOSED' then return item; end if;
  if item.rca_required and item.rca_submitted_at is null then raise exception 'Phải trình RCA trước khi kết thúc sự cố tái diễn'; end if;
  if not exists (select 1 from public.hnm_food_safety_incident_updates where incident_id=p_incident) then raise exception 'Cần ít nhất một nhật ký diễn biến trước khi kết thúc'; end if;
  update public.hnm_food_safety_incidents set status='CLOSED' where id=p_incident returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_close_food_safety_incident(p_incident uuid) OWNER TO postgres;

--
-- Name: hnm_canteen_milestones; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_canteen_milestones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    shift_date date NOT NULL,
    milestone integer NOT NULL,
    completed_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    created_by uuid NOT NULL,
    CONSTRAINT hnm_canteen_milestones_milestone_check CHECK (((milestone >= 1) AND (milestone <= 15)))
);


ALTER TABLE public.hnm_canteen_milestones OWNER TO postgres;

--
-- Name: fn_complete_canteen_milestone(uuid, date, integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_complete_canteen_milestone(p_key uuid, p_date date, p_milestone integer) RETURNS public.hnm_canteen_milestones
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_canteen_milestones;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CHEF') then raise exception 'Không có quyền ghi tiến độ ca'; end if;
  if p_key is null or p_date is null or not isfinite(p_date) or p_milestone is null or p_milestone not between 1 and 15
    or p_date <> (clock_timestamp() at time zone 'Asia/Ho_Chi_Minh')::date then raise exception 'Chỉ ghi mốc hợp lệ của ngày hiện tại'; end if;
  perform pg_advisory_xact_lock(27,hashtext(p_key::text));
  select * into item from public.hnm_canteen_milestones where idempotency_key=p_key;
  if found then
    if item.created_by <> auth.uid() or item.shift_date <> p_date or item.milestone <> p_milestone then raise exception 'Khóa chống trùng đã được dùng cho mốc khác'; end if;
    return item;
  end if;
  insert into public.hnm_canteen_milestones(idempotency_key,shift_date,milestone,created_by) values(p_key,p_date,p_milestone,auth.uid()) returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_complete_canteen_milestone(p_key uuid, p_date date, p_milestone integer) OWNER TO postgres;

--
-- Name: fn_correct_csat_survey(uuid, uuid, integer, text, integer[], boolean, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_correct_csat_survey(p_key uuid, p_id uuid, p_revision integer, p_channel text, p_scores integer[], p_archive boolean, p_reason text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_csat_surveys; previous public.hnm_csat_corrections;
  request jsonb; before_value jsonb; after_value jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được điều chỉnh khảo sát CSAT';
  end if;
  if p_key is null or p_id is null or p_revision is null or p_revision < 1 or p_archive is null
    or p_channel is null or p_channel not in ('CHANNEL_SABL','CHANNEL_CANTEEN_T2','CHANNEL_CANTEEN_T4','CHANNEL_MINI_MART')
    or p_scores is null or array_ndims(p_scores) is distinct from 1
    or array_length(p_scores, 1) is distinct from 6 or array_position(p_scores, null) is not null
    or not (p_scores <@ array[1,2,3,4]) or p_reason is null or length(btrim(p_reason)) not between 1 and 2000 then
    raise exception 'CSAT: cần kênh, 6 điểm hợp lệ và lý do điều chỉnh';
  end if;
  request := jsonb_build_object('id',p_id,'revision',p_revision,'channel',p_channel,
    'scores',p_scores,'archive',p_archive,'reason',btrim(p_reason));
  perform pg_advisory_xact_lock(39, hashtext(p_key::text));
  select * into previous from public.hnm_csat_corrections where idempotency_key = p_key;
  if found then
    if previous.created_by <> auth.uid() or previous.request <> request then
      raise exception 'Khóa chống trùng đã được dùng cho điều chỉnh khác';
    end if;
    return previous.after_data;
  end if;
  select * into item from public.hnm_csat_surveys where id = p_id for update;
  if not found then raise exception 'Không tìm thấy khảo sát'; end if;
  if item.revision <> p_revision or item.archived_at is not null then
    raise exception 'Khảo sát đã thay đổi hoặc đã lưu trữ; tải lại trước khi sửa';
  end if;
  before_value := to_jsonb(item);
  update public.hnm_csat_surveys set channel = p_channel, scores = p_scores, revision = revision + 1,
    archived_at = case when p_archive then clock_timestamp() else null end
    where id = p_id returning * into item;
  if 1 = any(p_scores) then
    insert into public.hnm_csat_actions(survey_id,updated_by) values (p_id,auth.uid())
      on conflict (survey_id) do nothing;
  end if;
  after_value := to_jsonb(item);
  insert into public.hnm_csat_corrections(idempotency_key,survey_id,created_by,reason,request,before_data,after_data)
    values(p_key,p_id,auth.uid(),btrim(p_reason),request,before_value,after_value);
  return after_value;
end $$;


ALTER FUNCTION public.fn_correct_csat_survey(p_key uuid, p_id uuid, p_revision integer, p_channel text, p_scores integer[], p_archive boolean, p_reason text) OWNER TO postgres;

--
-- Name: fn_create_dish(text, text, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_create_dish(p_name text, p_category text, p_price numeric) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_dish public.dishes;
BEGIN
  IF auth.uid() IS NULL OR coalesce(public.get_user_role(auth.uid()), '') NOT IN ('ADMIN', 'CHEF', 'QA') THEN
    RAISE EXCEPTION 'Không có quyền thêm món ăn';
  END IF;

  INSERT INTO public.dishes (name, dish_name, category, selling_price, standard_price, status)
  VALUES (p_name, p_name, p_category, p_price, p_price, 'ACTIVE')
  RETURNING * INTO v_dish;

  RETURN jsonb_build_object('success', true, 'message', 'Thêm món thành công', 'id', v_dish.id);
END;
$$;


ALTER FUNCTION public.fn_create_dish(p_name text, p_category text, p_price numeric) OWNER TO postgres;

--
-- Name: fn_create_dish_bom(uuid, jsonb, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_create_dish_bom(p_dish_id uuid, p_items jsonb, p_idempotency_key uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  actor uuid := auth.uid();
  existing public.dish_bom_versions%rowtype;
  item jsonb;
  ingredient uuid;
  item_unit text;
  stock_unit text;
  qty numeric;
  waste numeric;
  new_id uuid;
  next_version integer;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền tạo BOM';
  end if;
  if p_idempotency_key is null or p_dish_id is null
     or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Thông tin BOM không hợp lệ';
  end if;
  if jsonb_array_length(p_items) = 0 then
    raise exception 'BOM phải có ít nhất một nguyên liệu';
  end if;
  perform pg_advisory_xact_lock(71, hashtext(p_idempotency_key::text));
  select * into existing from public.dish_bom_versions where create_key = p_idempotency_key;
  if found then
    if existing.created_by is distinct from actor or existing.dish_id is distinct from p_dish_id
       or existing.create_payload is distinct from p_items then
      raise exception 'Idempotency key đã được dùng cho BOM khác';
    end if;
    return existing.id;
  end if;

  perform 1 from public.dishes where id = p_dish_id for update;
  if not found then raise exception 'Món ăn không tồn tại'; end if;
  select coalesce(max(version), 0) + 1 into next_version
    from public.dish_bom_versions where dish_id = p_dish_id;
  insert into public.dish_bom_versions(dish_id, version, created_by, create_key, create_payload)
    values (p_dish_id, next_version, actor, p_idempotency_key, p_items) returning id into new_id;

  for item in select value from jsonb_array_elements(p_items) order by value->>'ingredient_id' loop
    if jsonb_typeof(item) is distinct from 'object'
       or jsonb_typeof(item->'ingredient_id') is distinct from 'string'
       or jsonb_typeof(item->'unit') is distinct from 'string'
       or jsonb_typeof(item->'quantity_per_serving') is distinct from 'number'
       or jsonb_typeof(item->'waste_percent') is distinct from 'number' then
      raise exception 'Dòng BOM phải có nguyên liệu, đơn vị, định lượng và tỷ lệ hao hụt hợp lệ';
    end if;
    begin
      ingredient := (item->>'ingredient_id')::uuid;
    exception when others then
      raise exception 'Mã nguyên liệu không phải định dạng UUID hợp lệ';
    end;
    item_unit := nullif(btrim(item->>'unit'), '');
    qty := (item->>'quantity_per_serving')::numeric;
    waste := (item->>'waste_percent')::numeric;
    if ingredient is null or item_unit is null or qty <= 0 or waste < 0
       or qty >= 1000000000000 or waste >= 1000000000000
       or trunc(qty, 6) <> qty or trunc(waste, 6) <> waste then
      raise exception 'Định lượng hoặc tỷ lệ hao hụt không hợp lệ (tối đa 6 chữ số thập phân)';
    end if;
    select unit into stock_unit from public.ingredients where ingredient_id = ingredient for share;
    if not found then raise exception 'Nguyên liệu % không tồn tại', ingredient; end if;
    if stock_unit is distinct from item_unit then
      raise exception 'Đơn vị BOM của % phải khớp đơn vị kho %', ingredient, stock_unit;
    end if;
    if exists (select 1 from public.dish_bom_items where bom_version_id = new_id and ingredient_id = ingredient) then
      raise exception 'Nguyên liệu % bị trùng trong BOM', ingredient;
    end if;
    insert into public.dish_bom_items(bom_version_id, ingredient_id, quantity_per_serving, unit, waste_percent)
      values (new_id, ingredient, qty, item_unit, waste);
  end loop;
  return new_id;
end;
$$;


ALTER FUNCTION public.fn_create_dish_bom(p_dish_id uuid, p_items jsonb, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_create_mart_transaction(jsonb, text, numeric, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_create_mart_transaction(p_items jsonb, p_method text, p_amount_collected numeric, p_idempotency_key uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_existing_id uuid;
  v_total numeric := 0;
  v_item jsonb;
  v_prod_id uuid;
  v_qty numeric;
  v_items_json jsonb := '[]'::jsonb;
  v_prod record;
BEGIN
  -- Kiểm tra quyền
  IF v_user_id IS NULL OR coalesce(public.get_user_role(v_user_id), '') NOT IN ('ADMIN', 'CASHIER') THEN
    RAISE EXCEPTION 'Chỉ ADMIN hoặc CASHIER được bán hàng';
  END IF;
  
  -- Kiểm tra chống trùng (Idempotency)
  SELECT id INTO v_existing_id FROM public.sales_transactions WHERE idempotency_key = p_idempotency_key;
  IF FOUND THEN 
    RETURN v_existing_id; 
  END IF;

  -- Duyệt qua từng sản phẩm trong giỏ hàng
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_items) LOOP
    v_prod_id := (v_item->>'item_id')::uuid;
    v_qty := (v_item->>'quantity')::numeric;
    
    -- 🟢 ĐÃ SỬA: Gọi đúng bảng hnm_products và đúng tên cột (product_name, selling_price)
    SELECT id, product_name, selling_price, stock_quantity INTO v_prod FROM public.hnm_products WHERE id = v_prod_id FOR UPDATE;
    IF NOT FOUND THEN 
      RAISE EXCEPTION 'Sản phẩm không tồn tại trong hệ thống'; 
    END IF;
    
    -- Kiểm tra tồn kho
    IF v_prod.stock_quantity < v_qty THEN 
      RAISE EXCEPTION 'Sản phẩm % không đủ tồn kho (Còn: %)', v_prod.product_name, v_prod.stock_quantity; 
    END IF;

    -- Trừ tồn kho
    UPDATE public.hnm_products SET stock_quantity = stock_quantity - v_qty WHERE id = v_prod_id;

    -- Tính tiền và lưu snapshot sản phẩm vào JSON
    v_total := v_total + (v_prod.selling_price * v_qty);
    v_items_json := v_items_json || jsonb_build_array(jsonb_build_object(
      'product_id', v_prod.id, 'product_name', v_prod.product_name, 'quantity', v_qty, 'selling_price', v_prod.selling_price
    ));
  END LOOP;

  -- Lưu hóa đơn tổng
  INSERT INTO public.sales_transactions (
    items_json, method, total_gross_amount, amount_collected, status, created_by, idempotency_key, location
  ) VALUES (
    v_items_json, p_method, v_total, p_amount_collected, 'COMPLETED', v_user_id, p_idempotency_key, 'Siêu thị T1'
  ) RETURNING id INTO v_existing_id;

  RETURN v_existing_id;
END; $$;


ALTER FUNCTION public.fn_create_mart_transaction(p_items jsonb, p_method text, p_amount_collected numeric, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_create_master02_po(uuid, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_create_master02_po(p_key uuid, p_request jsonb) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
    declare
      existing public.purchase_orders%rowtype;
      header public.purchase_orders%rowtype;
      item jsonb;
      qty numeric;
      unit_price numeric;
      sum_total numeric := 0;
      item_row public.purchase_order_details%rowtype;
    begin
      if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','FINANCE') then
        raise exception 'Chỉ ADMIN hoặc FINANCE được phát hành PO';
      end if;
      if p_key is null or jsonb_typeof(p_request) is distinct from 'object'
        or nullif(btrim(p_request->>'po_code'), '') is null or nullif(p_request->>'supplier_id','') is null
        or nullif(p_request->>'order_date','') is null or jsonb_typeof(p_request->'items') is distinct from 'array' then
        raise exception 'Thông tin PO không hợp lệ';
      end if;
      if jsonb_array_length(p_request->'items') not between 1 and 500 then raise exception 'PO phải có từ 1 đến 500 dòng'; end if;
      perform pg_advisory_xact_lock(14, hashtext(p_key::text));
      select * into existing from public.purchase_orders where master02_key = p_key;
      if found then
        if existing.master02_request is distinct from p_request then raise exception 'Khóa chống trùng đã được dùng cho PO khác'; end if;
        return existing.po_id;
      end if;
      if not exists (select 1 from public.suppliers where supplier_id::text = p_request->>'supplier_id' and status = 'ACTIVE') then
        raise exception 'Nhà cung cấp không tồn tại hoặc không hoạt động';
      end if;
      for item in select value from jsonb_array_elements(p_request->'items') loop
        if nullif(item->>'ingredient_id','') is null or not exists (select 1 from public.ingredients where ingredient_id::text = item->>'ingredient_id') then raise exception 'Nguyên liệu không hợp lệ'; end if;
        qty := public.fn_master02_quantity(nullif(item->>'cleanNormPerServing','')::numeric, nullif(item->>'estimatedServings','')::numeric,
          nullif(item->>'recoveryRate','')::numeric, nullif(item->>'approvedBufferRate','')::numeric, nullif(item->>'packageSize','')::numeric);
        unit_price := nullif(item->>'unit_price','')::numeric;
        if unit_price is null or unit_price::text in ('NaN','Infinity','-Infinity') or unit_price < 0 then raise exception 'Đơn giá không hợp lệ'; end if;
        sum_total := sum_total + qty * unit_price;
      end loop;
      header := jsonb_populate_record(null::public.purchase_orders, jsonb_build_object('supplier_id', p_request->>'supplier_id'));
      insert into public.purchase_orders(po_code,supplier_id,order_date,notes,total_amount,status,master02_key,master02_request)
      values (btrim(p_request->>'po_code'),header.supplier_id,(p_request->>'order_date')::date,nullif(p_request->>'notes',''),sum_total,'DRAFT',p_key,p_request)
      returning * into header;
      for item in select value from jsonb_array_elements(p_request->'items') loop
        qty := public.fn_master02_quantity((item->>'cleanNormPerServing')::numeric,(item->>'estimatedServings')::numeric,
          (item->>'recoveryRate')::numeric,(item->>'approvedBufferRate')::numeric,(item->>'packageSize')::numeric);
        item_row := jsonb_populate_record(null::public.purchase_order_details, jsonb_build_object('ingredient_id', item->>'ingredient_id'));
        insert into public.purchase_order_details(po_id,ingredient_id,quantity,unit,unit_price,total_price,clean_norm_per_serving,estimated_servings,recovery_rate,approved_buffer_rate,package_size)
        select header.po_id,item_row.ingredient_id,qty,i.unit,(item->>'unit_price')::numeric,qty*(item->>'unit_price')::numeric,
          (item->>'cleanNormPerServing')::numeric,(item->>'estimatedServings')::numeric,(item->>'recoveryRate')::numeric,(item->>'approvedBufferRate')::numeric,(item->>'packageSize')::numeric
        from public.ingredients i where i.ingredient_id::text = item->>'ingredient_id';
      end loop;
      update public.purchase_orders set status='SENT' where po_id=header.po_id;
      return header.po_id;
    end $$;


ALTER FUNCTION public.fn_create_master02_po(p_key uuid, p_request jsonb) OWNER TO postgres;

--
-- Name: fn_create_pos_transaction(text, jsonb, text, numeric, text, smallint, text, uuid, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_create_pos_transaction(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_method text;
  v_customer_type text := nullif(btrim(p_customer_type), '');
  v_location text := nullif(btrim(p_location), '');
  v_request jsonb;
  v_existing_id uuid;
  v_existing_request jsonb;
  v_item jsonb;
  v_item_id text;
  v_quantity numeric;
  v_unit_price numeric;
  v_item_total numeric;
  v_total numeric := 0;
  v_items jsonb := '[]'::jsonb;
  v_item_name text;
  v_category text;
  v_station_name text;
  v_unit text;
  v_menu_item record;
  v_dish record;
begin
  if v_user_id is null then
    raise exception 'Authentication is required to record a POS transaction';
  end if;

  if p_origin_user_id is distinct from v_user_id then
    raise exception 'POS transactions must be submitted by the cashier who created them';
  end if;

  if coalesce(public.get_user_role(v_user_id), '') not in ('ADMIN', 'CASHIER') then
    raise exception 'Only ADMIN or CASHIER can record a POS transaction';
  end if;

  if p_idempotency_key is null then
    raise exception 'An idempotency key is required';
  end if;

  if p_catalog_source is null or p_catalog_source not in ('DISH', 'MENU') then
    raise exception 'Unsupported POS catalog source';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'A POS transaction must contain at least one item';
  end if;

  v_method := case upper(btrim(coalesce(p_method, '')))
    when 'TRANSFER' then 'QR_TRANSFER'
    else upper(btrim(coalesce(p_method, '')))
  end;
  if v_method not in ('CASH', 'QR_TRANSFER') then
    raise exception 'Unsupported POS payment method';
  end if;

  if v_customer_type is null or length(v_customer_type) > 50 then
    raise exception 'A valid customer type is required';
  end if;

  if p_amount_collected is null or p_amount_collected < 0 then
    raise exception 'Collected amount must be zero or greater';
  end if;

  if p_floor is not null and p_floor < 1 then
    raise exception 'Floor must be a positive number';
  end if;

  v_request := jsonb_build_object(
    'catalog_source', p_catalog_source,
    'items', p_items,
    'method', v_method,
    'amount_collected', p_amount_collected,
    'customer_type', v_customer_type,
    'floor', p_floor,
    'location', v_location
  );

  perform pg_advisory_xact_lock(3, hashtext(p_idempotency_key::text));

  select id, idempotency_payload
    into v_existing_id, v_existing_request
    from public.sales_transactions
   where idempotency_key = p_idempotency_key;

  if found then
    if v_existing_request is distinct from v_request then
      raise exception 'Idempotency key was already used for a different POS transaction';
    end if;
    return v_existing_id;
  end if;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Each POS item must be an object';
    end if;

    v_item_id := nullif(btrim(v_item->>'item_id'), '');
    if v_item_id is null then
      raise exception 'Each POS item must include an item_id';
    end if;

    begin
      v_quantity := (v_item->>'quantity')::numeric;
    exception when invalid_text_representation or numeric_value_out_of_range then
      raise exception 'POS item quantity must be a valid positive integer';
    end;

    if v_quantity is null or v_quantity < 1 or v_quantity <> trunc(v_quantity) or v_quantity > 10000 then
      raise exception 'POS item quantity must be a positive integer no greater than 10000';
    end if;

    if p_catalog_source = 'DISH' then
      select dish_id, id, coalesce(nullif(btrim(dish_name), ''), nullif(btrim(name), '')) as item_name,
             coalesce(category, '') as item_category, standard_price
        into v_dish
        from public.dishes
       where (dish_id::text = v_item_id or id::text = v_item_id)
         and status = 'ACTIVE'
       order by case when dish_id::text = v_item_id then 0 else 1 end
       limit 1;

      if not found then
        raise exception 'POS item % is no longer active', v_item_id;
      end if;

      v_item_id := coalesce(v_dish.dish_id::text, v_dish.id::text);
      v_item_name := v_dish.item_name;
      v_category := v_dish.item_category;
      v_station_name := '';
      v_unit := '';
      v_unit_price := coalesce(v_dish.standard_price, 0);
    else
      select id::text as item_id, item_name, category, station_name, price, unit
        into v_menu_item
        from public.hnm_menu_items
       where id::text = v_item_id
         and is_active = true
       limit 1;

      if not found then
        raise exception 'POS menu item % is no longer active', v_item_id;
      end if;

      v_item_id := v_menu_item.item_id;
      v_item_name := v_menu_item.item_name;
      v_category := coalesce(v_menu_item.category, '');
      v_station_name := coalesce(v_menu_item.station_name, '');
      v_unit := coalesce(v_menu_item.unit, '');
      v_unit_price := coalesce(v_menu_item.price, 0);
    end if;

    if v_item_name is null or v_unit_price < 0 then
      raise exception 'POS catalog item % has invalid name or price', v_item_id;
    end if;

    v_item_total := round(v_unit_price * v_quantity, 2);
    v_total := v_total + v_item_total;
    v_items := v_items || jsonb_build_array(jsonb_build_object(
      'id', v_item_id,
      'product_id', v_item_id,
      'item_name', v_item_name,
      'product_name', v_item_name,
      'category', v_category,
      'station_name', v_station_name,
      'unit', v_unit,
      'unit_price', v_unit_price,
      'selling_price', v_unit_price,
      'quantity', v_quantity,
      'total_price', v_item_total
    ));
  end loop;

  if p_amount_collected < v_total then
    raise exception 'Collected amount is less than the server-calculated transaction total';
  end if;

  if v_method = 'QR_TRANSFER' and p_amount_collected <> v_total then
    raise exception 'Transferred amount must equal the server-calculated transaction total';
  end if;

  insert into public.sales_transactions (
    items_json,
    method,
    total_gross_amount,
    amount_collected,
    customer_type,
    status,
    floor,
    location,
    created_by,
    idempotency_key,
    idempotency_payload
  )
  values (
    v_items,
    v_method,
    v_total,
    p_amount_collected,
    v_customer_type,
    'COMPLETED',
    p_floor,
    v_location,
    v_user_id,
    p_idempotency_key,
    v_request
  )
  returning id into v_existing_id;

  return v_existing_id;
end;
$$;


ALTER FUNCTION public.fn_create_pos_transaction(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_create_pos_transaction_device(text, jsonb, text, numeric, text, smallint, text, uuid, uuid, uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_create_pos_transaction_device(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid, p_device_id uuid, p_device_secret text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
declare device_floor smallint; existing_device uuid; transaction_id uuid;
begin
  if auth.uid() is null or p_origin_user_id is distinct from auth.uid() then
    raise exception 'Phiên đăng nhập không khớp nhân viên tạo giao dịch';
  end if;
  if p_device_id is null or p_device_secret is null or p_device_secret !~ '^[0-9a-f]{64}$'
    or p_idempotency_key is null then
    raise exception 'Dispositivo POS não vinculado; procure o administrador';
  end if;
  select d.floor into device_floor from public.hnm_pos_devices d
    join public.hnm_pos_device_credentials c on c.device_id = d.id
    where d.id = p_device_id
      and c.credential_hash = encode(sha256(convert_to(p_device_secret, 'UTF8')), 'hex');
  if not found or p_floor is distinct from device_floor or device_floor not in (2, 4) then
    raise exception 'Thiết bị POS hoặc tầng không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(3, hashtext(p_idempotency_key::text));
  select pos_device_id into existing_device from public.sales_transactions
    where idempotency_key = p_idempotency_key;
  if found and existing_device is distinct from p_device_id then
    raise exception 'Giao dịch trước không thuộc thiết bị; cần đối soát';
  end if;
  transaction_id := public.fn_create_pos_transaction(p_catalog_source, p_items, p_method,
    p_amount_collected, p_customer_type, p_floor, p_location, p_origin_user_id, p_idempotency_key);
  update public.sales_transactions set pos_device_id = p_device_id
    where id = transaction_id and pos_device_id is null;
  return transaction_id;
end $_$;


ALTER FUNCTION public.fn_create_pos_transaction_device(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid, p_device_id uuid, p_device_secret text) OWNER TO postgres;

--
-- Name: fn_create_stocktake_draft(text, date, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_create_stocktake_draft(p_code text, p_date date, p_warehouse text, p_notes text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  actor uuid := auth.uid();
  session_id uuid;
  line_count integer;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'WAREHOUSE') then
    raise exception 'Chỉ ADMIN hoặc PHỤ TRÁCH KHO được tạo phiếu kiểm kê nháp';
  end if;
  if nullif(btrim(p_code), '') is null or length(btrim(p_code)) > 80
    or p_date is null or not isfinite(p_date)
    or nullif(btrim(p_warehouse), '') is null or length(p_warehouse) > 120
    or (p_notes is not null and length(p_notes) > 1000) then
    raise exception 'Thông tin phiếu kiểm kê không hợp lệ';
  end if;

  perform pg_advisory_xact_lock(41, hashtext(btrim(p_code)));
  if exists (select 1 from public.hnm_stocktake_sessions where stocktake_code = btrim(p_code)) then
    raise exception 'Mã phiếu kiểm kê đã tồn tại';
  end if;

  insert into public.hnm_stocktake_sessions(stocktake_code, warehouse, stocktake_date, notes, created_by)
    values (btrim(p_code), btrim(p_warehouse), p_date, nullif(btrim(p_notes), ''), actor)
    returning id into session_id;

  -- ĐÃ SỬA LỖI TẠI ĐÂY: Ép kiểu ingredient_id::text trong hàm COALESCE
  insert into public.hnm_stocktake_lines(
    session_id, batch_id, batch_code, ingredient_id, ingredient_name, warehouse, expiry_date, unit, system_qty
  )
  select session_id, b.id, b.batch_code, b.ingredient_id::text,
    coalesce(nullif(b.name, ''), b.ingredient_id::text), nullif(to_jsonb(b)->>'warehouse', ''),
    b.expiry_date, b.unit, coalesce(b.qty, 0)
  from public.inventory_batches b
  where coalesce(nullif(to_jsonb(b)->>'warehouse', ''), '__UNASSIGNED__') = btrim(p_warehouse)
  order by b.expiry_date nulls last, b.batch_code, b.id;
  
  get diagnostics line_count = row_count;
  if line_count = 0 then raise exception 'Kho chưa có lô để kiểm kê; không tạo phiếu rỗng'; end if;
  return session_id;
end;
$$;


ALTER FUNCTION public.fn_create_stocktake_draft(p_code text, p_date date, p_warehouse text, p_notes text) OWNER TO postgres;

--
-- Name: fn_create_supplier_contract(text, text, numeric, date, date, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_create_supplier_contract(p_supplier_id text, p_ingredient_id text, p_contract_unit_price numeric, p_effective_from date, p_effective_to date, p_idempotency_key text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare result uuid; previous public.confidential_supplier_contracts%rowtype; ingredient_uuid uuid;
begin
  if not public.fn_can_manage_supplier_prices() then
    raise exception 'Chỉ TQL_DU_AN hoặc KE_TOAN_DU_AN được thay đổi đơn giá nhà cung cấp';
  end if;
  if nullif(btrim(p_idempotency_key), '') is null or nullif(btrim(p_supplier_id), '') is null
    or nullif(btrim(p_ingredient_id), '') is null or p_contract_unit_price is null
    or p_contract_unit_price::text in ('NaN','Infinity','-Infinity') or p_contract_unit_price < 0
    or p_effective_from is null or not isfinite(p_effective_from)
    or (p_effective_to is not null and (not isfinite(p_effective_to) or p_effective_to < p_effective_from)) then
    raise exception 'Thông tin giá hợp đồng không hợp lệ';
  end if;
  if not exists (select 1 from public.suppliers where supplier_id::text = p_supplier_id) then
    raise exception 'Không tìm thấy nhà cung cấp';
  end if;
  begin
    ingredient_uuid := p_ingredient_id::uuid;
  exception when invalid_text_representation then
    raise exception 'Mã nguyên liệu phải là UUID hợp lệ';
  end;
  perform pg_advisory_xact_lock(1, hashtext(p_idempotency_key));
  select * into previous from public.confidential_supplier_contracts where idempotency_key = p_idempotency_key;
  if found then
    if previous.supplier_id <> p_supplier_id or previous.ingredient_id <> ingredient_uuid
      or previous.contract_unit_price <> p_contract_unit_price or previous.effective_from <> p_effective_from
      or previous.effective_to is distinct from p_effective_to then
      raise exception 'Khóa idempotency đã được dùng cho thông tin hợp đồng khác';
    end if;
    return previous.contract_id;
  end if;
  perform pg_advisory_xact_lock(0, hashtext(jsonb_build_array(p_supplier_id, p_ingredient_id)::text));
  if exists (select 1 from public.confidential_supplier_contracts c where c.supplier_id = p_supplier_id
    and c.ingredient_id = ingredient_uuid and c.is_active
    and daterange(c.effective_from, c.effective_to, '[]') && daterange(p_effective_from, p_effective_to, '[]')) then
    raise exception 'Khoảng hiệu lực bị trùng với hợp đồng đang hoạt động';
  end if;
  insert into public.confidential_supplier_contracts(supplier_id,ingredient_id,contract_unit_price,effective_from,effective_to,is_active,idempotency_key)
  values(p_supplier_id,ingredient_uuid,p_contract_unit_price,p_effective_from,p_effective_to,true,p_idempotency_key)
  returning contract_id into result;
  return result;
end $$;


ALTER FUNCTION public.fn_create_supplier_contract(p_supplier_id text, p_ingredient_id text, p_contract_unit_price numeric, p_effective_from date, p_effective_to date, p_idempotency_key text) OWNER TO postgres;

--
-- Name: production_batches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.production_batches (
    batch_id uuid DEFAULT gen_random_uuid() NOT NULL,
    dish_name text NOT NULL,
    phase text,
    target_qty numeric(14,2) NOT NULL,
    delivered_qty numeric(14,2) DEFAULT 0 NOT NULL,
    quantity numeric(14,2),
    status text DEFAULT 'PENDING'::text NOT NULL,
    deadline time without time zone,
    batch_date date DEFAULT CURRENT_DATE NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    estimated_cost numeric(14,2) DEFAULT 0 NOT NULL,
    therapeutic_meal_session text,
    therapeutic_diet_code text,
    therapeutic_recipe_id uuid,
    therapeutic_group_revision integer DEFAULT 1 NOT NULL,
    delivery_idempotency_key uuid,
    CONSTRAINT production_batches_phase_check CHECK ((phase = ANY (ARRAY['PHASE_1'::text, 'PHASE_2'::text]))),
    CONSTRAINT production_batches_target_qty_check CHECK ((target_qty > (0)::numeric))
);


ALTER TABLE public.production_batches OWNER TO postgres;

--
-- Name: fn_deliver_production_batch(uuid, numeric, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_deliver_production_batch(p_batch_id uuid, p_delivered_qty numeric, p_idempotency_key uuid) RETURNS public.production_batches
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  result public.production_batches;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền bàn giao mẻ sản xuất';
  end if;

  if p_idempotency_key is null or coalesce(p_delivered_qty, 0) <= 0 then
    raise exception 'Số lượng bàn giao phải lớn hơn 0';
  end if;

  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result from public.production_batches
   where delivery_idempotency_key = p_idempotency_key;
  if found then
    if result.batch_id is distinct from p_batch_id
       or result.delivered_qty is distinct from p_delivered_qty then
      raise exception 'Idempotency key đã được dùng cho một bàn giao khác';
    end if;
    return result;
  end if;

  update public.production_batches
     set status = 'DELIVERED',
         delivered_qty = p_delivered_qty,
         delivery_idempotency_key = p_idempotency_key
   where batch_id = p_batch_id
     and status <> 'DELIVERED'
   returning * into result;

  if result.batch_id is null then
    raise exception 'Không tìm thấy mẻ sản xuất';
  end if;
  return result;
end;
$$;


ALTER FUNCTION public.fn_deliver_production_batch(p_batch_id uuid, p_delivered_qty numeric, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_deliver_therapeutic_orders(uuid, uuid[], uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_deliver_therapeutic_orders(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) RETURNS uuid[]
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
BEGIN
  IF auth.uid() IS NULL OR coalesce(public.get_user_role(auth.uid()), '') NOT IN ('ADMIN', 'CHEF', 'QA') THEN
    RAISE EXCEPTION 'Không có quyền bàn giao suất ăn lâm sàng';
  END IF;
  IF p_batch_id IS NULL OR p_idempotency_key IS NULL OR coalesce(cardinality(p_order_ids), 0) = 0 THEN
    RAISE EXCEPTION 'Mẻ, danh sách y lệnh và khóa chống trùng là bắt buộc';
  END IF;
  
  RETURN public.fn_deliver_therapeutic_orders_without_export(p_batch_id, p_order_ids, p_idempotency_key);
END;
$$;


ALTER FUNCTION public.fn_deliver_therapeutic_orders(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_deliver_therapeutic_orders_without_export(uuid, uuid[], uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_deliver_therapeutic_orders_without_export(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) RETURNS uuid[]
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_order_ids uuid[];
  v_existing public.therapeutic_delivery_requests%rowtype;
  v_batch public.production_batches%rowtype;
  v_delivery_count integer;
  v_status_after_delivery text;
begin
  if v_user_id is null
     or coalesce(public.get_user_role(v_user_id), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền bàn giao suất ăn lâm sàng';
  end if;
  if p_batch_id is null or p_idempotency_key is null or coalesce(cardinality(p_order_ids), 0) = 0 then
    raise exception 'Mẻ, danh sách y lệnh và khóa chống trùng là bắt buộc';
  end if;

  select array_agg(order_id order by order_id)
    into v_order_ids
    from (select distinct unnest(p_order_ids) as order_id) selected;
  if cardinality(v_order_ids) <> cardinality(p_order_ids) then
    raise exception 'Danh sách y lệnh có mã trùng';
  end if;

  perform pg_advisory_xact_lock(5, hashtext(p_idempotency_key::text));
  select * into v_existing
    from public.therapeutic_delivery_requests
   where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.batch_id is distinct from p_batch_id
       or v_existing.order_ids is distinct from v_order_ids
       or v_existing.created_by is distinct from v_user_id then
      raise exception 'Khóa chống trùng đã được dùng cho lần bàn giao khác';
    end if;
    return v_existing.order_ids;
  end if;

  select * into v_batch
    from public.production_batches
   where batch_id = p_batch_id
     and therapeutic_recipe_id is not null
   for update;
  if not found then
    raise exception 'Không tìm thấy mẻ lâm sàng có công thức khớp chính xác';
  end if;
  if v_batch.status <> 'PACKAGED' then
    raise exception 'Mẻ lâm sàng phải ở trạng thái đã đóng gói trước khi bàn giao';
  end if;
  if not exists (
    select 1
      from pg_trigger trigger_row
     where trigger_row.tgrelid = 'public.production_batches'::regclass
       and trigger_row.tgname = 'enforce_batch_delivery_qa'
       and trigger_row.tgenabled in ('O', 'A')
       and not trigger_row.tgisinternal
       and trigger_row.tgfoid = to_regprocedure('public.enforce_batch_delivery_qa()')
  ) then
    raise exception 'Chưa cài đặt hoặc chưa bật cổng QA cho mẻ Bếp B1';
  end if;

  select count(*)::integer
    into v_delivery_count
    from public.hnm_therapeutic_orders orders
   where orders.id = any(v_order_ids)
     and orders.production_batch_id = p_batch_id
     and upper(coalesce(orders.status, '')) = 'PACKAGED';
  if v_delivery_count <> cardinality(v_order_ids) then
    raise exception 'Mọi y lệnh phải thuộc đúng mẻ và ở trạng thái đã đóng gói';
  end if;
  if coalesce(v_batch.delivered_qty, 0) + v_delivery_count > v_batch.target_qty then
    raise exception 'Số suất bàn giao vượt số lượng của mẻ';
  end if;

  perform set_config('hnm.therapeutic_delivery_rpc', 'on', true);
  update public.hnm_therapeutic_orders
     set status = 'Delivered'
   where id = any(v_order_ids)
     and production_batch_id = p_batch_id;

  update public.production_batches
     set delivered_qty = coalesce(delivered_qty, 0) + v_delivery_count,
         status = 'DELIVERED',
         updated_at = now()
   where batch_id = p_batch_id;

  select case
           when bool_and(lower(coalesce(status, '')) = 'delivered') then 'DELIVERED'
           when bool_and(lower(coalesce(status, '')) in ('delivered', 'packaged')) then 'PACKAGED'
           when bool_or(upper(coalesce(status, '')) in ('PROCESSING', 'PREPARING')) then 'PREPARING'
           else 'PENDING'
         end
    into v_status_after_delivery
    from public.hnm_therapeutic_orders
   where production_batch_id = p_batch_id
     and lower(coalesce(status, '')) not in ('cancelled', 'canceled');

  update public.production_batches
     set status = v_status_after_delivery,
         updated_at = now()
   where batch_id = p_batch_id
     and therapeutic_recipe_id is not null
     and status is distinct from v_status_after_delivery;

  perform set_config('hnm.therapeutic_delivery_rpc', 'off', true);

  insert into public.therapeutic_delivery_requests (idempotency_key, batch_id, order_ids, created_by)
  values (p_idempotency_key, p_batch_id, v_order_ids, v_user_id);

  return v_order_ids;
end;
$$;


ALTER FUNCTION public.fn_deliver_therapeutic_orders_without_export(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: hnm_three_step_inspections; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_three_step_inspections (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    step_type smallint NOT NULL,
    dish_name text NOT NULL,
    sample_box_code text,
    sample_weight_ml numeric NOT NULL,
    storage_temp numeric NOT NULL,
    expiry_time timestamp with time zone NOT NULL,
    inspector_signature text NOT NULL,
    status text DEFAULT 'Storing'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    production_batch_id uuid,
    idempotency_key uuid,
    disposal_idempotency_key uuid,
    sample_type text,
    inspection_details jsonb,
    thaw_log_id uuid,
    CONSTRAINT hnm_three_step_inspections_sample_weight_ml_check CHECK ((sample_weight_ml > (0)::numeric)),
    CONSTRAINT hnm_three_step_inspections_status_check CHECK ((status = ANY (ARRAY['Storing'::text, 'Incidents'::text, 'Disposed'::text]))),
    CONSTRAINT hnm_three_step_inspections_step_type_check CHECK (((step_type >= 1) AND (step_type <= 3)))
);


ALTER TABLE public.hnm_three_step_inspections OWNER TO postgres;

--
-- Name: fn_dispose_three_step_sample(uuid, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_dispose_three_step_sample(p_inspection_id uuid, p_idempotency_key uuid) RETURNS public.hnm_three_step_inspections
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  result public.hnm_three_step_inspections;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền hủy mẫu kiểm thực';
  end if;
  if p_inspection_id is null or p_idempotency_key is null then
    raise exception 'Thiếu mã mẫu hoặc idempotency key';
  end if;

  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result
    from public.hnm_three_step_inspections
    where disposal_idempotency_key = p_idempotency_key;
  if found then
    if result.id is distinct from p_inspection_id or result.status is distinct from 'Disposed' then
      raise exception 'Idempotency key đã được dùng cho thao tác khác';
    end if;
    return result;
  end if;

  update public.hnm_three_step_inspections
     set status = 'Disposed',
         disposal_idempotency_key = p_idempotency_key
   where id = p_inspection_id
   returning * into result;
  if result.id is null then
    raise exception 'Không tìm thấy mẫu kiểm thực';
  end if;
  return result;
end;
$$;


ALTER FUNCTION public.fn_dispose_three_step_sample(p_inspection_id uuid, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_dispose_three_step_sample_v2(uuid, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_dispose_three_step_sample_v2(p_id uuid, p_key uuid) RETURNS public.hnm_three_step_inspections
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare sample public.hnm_three_step_inspections;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền hủy mẫu kiểm thực';
  end if;
  select * into sample from public.hnm_three_step_inspections where id = p_id for update;
  if not found or sample.expiry_time is null or sample.expiry_time > now() then raise exception 'C.5.05-BM: Chưa đủ 24 giờ lưu mẫu'; end if;
  if sample.status = 'Disposed' and sample.disposal_idempotency_key is distinct from p_key then
    raise exception 'Mẫu kiểm thực đã được hủy';
  end if;
  
  if to_regprocedure('public.fn_dispose_three_step_sample(uuid,uuid)') is not null then
    return public.fn_dispose_three_step_sample(p_id, p_key);
  else
    update public.hnm_three_step_inspections set status = 'Disposed', disposal_idempotency_key = p_key where id = p_id returning * into sample;
    return sample;
  end if;
end $$;


ALTER FUNCTION public.fn_dispose_three_step_sample_v2(p_id uuid, p_key uuid) OWNER TO postgres;

--
-- Name: hnm_pos_devices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_pos_devices (
    id uuid NOT NULL,
    device_name text NOT NULL,
    floor smallint NOT NULL,
    registered_by uuid NOT NULL,
    registered_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hnm_pos_devices_device_name_check CHECK (((length(btrim(device_name)) >= 1) AND (length(btrim(device_name)) <= 100))),
    CONSTRAINT hnm_pos_devices_floor_check CHECK ((floor = ANY (ARRAY[2, 4])))
);


ALTER TABLE public.hnm_pos_devices OWNER TO postgres;

--
-- Name: fn_enroll_pos_device(uuid, text, smallint, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_enroll_pos_device(p_id uuid, p_name text, p_floor smallint, p_secret text) RETURNS public.hnm_pos_devices
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
declare device public.hnm_pos_devices; credential public.hnm_pos_device_credentials;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được liên kết thiết bị POS';
  end if;
  if p_secret is null or p_secret !~ '^[0-9a-f]{64}$' then
    raise exception 'Thông tin xác thực thiết bị POS không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(32, hashtext(p_id::text));
  device := public.fn_register_pos_device(p_id, p_name, p_floor);
  select * into credential from public.hnm_pos_device_credentials where device_id = p_id;
  if found then
    if credential.enrolled_by <> auth.uid()
      or credential.credential_hash <> encode(sha256(convert_to(p_secret, 'UTF8')), 'hex') then
      raise exception 'Thiết bị đã có thông tin xác thực khác';
    end if;
  else
    insert into public.hnm_pos_device_credentials(device_id, credential_hash, enrolled_by)
    values (p_id, encode(sha256(convert_to(p_secret, 'UTF8')), 'hex'), auth.uid());
  end if;
  return device;
end $_$;


ALTER FUNCTION public.fn_enroll_pos_device(p_id uuid, p_name text, p_floor smallint, p_secret text) OWNER TO postgres;

--
-- Name: fn_financial_summary(date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_financial_summary(p_report_date date DEFAULT CURRENT_DATE) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_pos_revenue numeric := 0;
  v_clinical_revenue numeric := 0;
  v_export_cogs numeric := 0;
  v_production_cost numeric := 0;
  v_labor_cost numeric := 0;
  v_closing_stock numeric := 0;
  v_month_text text := to_char(p_report_date, 'YYYY-MM');
  v_days_in_month integer := extract(day from (date_trunc('month', p_report_date) + interval '1 month - 1 day'))::integer;
begin
  select coalesce(sum(total_gross_amount), 0)
  into v_pos_revenue
  from public.sales_transactions
  where status = 'COMPLETED'
    and created_at::date = p_report_date;

  select coalesce(sum(total_price), 0)
  into v_clinical_revenue
  from public.hnm_therapeutic_orders
  where lower(coalesce(status, '')) = 'completed'
    and order_date = p_report_date;

  select coalesce(sum(total_value), 0)
  into v_export_cogs
  from public.stock_exports
  where export_date = p_report_date;

  select coalesce(sum(estimated_cost), 0)
  into v_production_cost
  from public.production_batches
  where batch_date = p_report_date;

  select coalesce(sum(
    case
      when coalesce(net_salary, 0) > 0 then net_salary
      else coalesce(total_salary, 0)
    end
  ), 0) / v_days_in_month
  into v_labor_cost
  from public.hnm_payrolls
  where month_year = v_month_text
    and lower(coalesce(status, '')) <> 'cancelled';

  select coalesce(sum(qty * coalesce(unit_cost, 0)), 0)
  into v_closing_stock
  from public.inventory_batches
  where qty > 0;

  return jsonb_build_object(
    'report_date', p_report_date,
    'pos_revenue', v_pos_revenue,
    'clinical_revenue', v_clinical_revenue,
    'total_revenue', v_pos_revenue + v_clinical_revenue,
    'export_cogs', v_export_cogs,
    'production_cost', v_production_cost,
    'cogs', v_export_cogs + v_production_cost,
    'labor_cost', v_labor_cost,
    'opex', v_labor_cost,
    'closing_stock_value', v_closing_stock,
    'net_profit', v_pos_revenue + v_clinical_revenue - v_export_cogs - v_production_cost - v_labor_cost
  );
end;
$$;


ALTER FUNCTION public.fn_financial_summary(p_report_date date) OWNER TO postgres;

--
-- Name: fn_food_cost_source_summary(date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_food_cost_source_summary(p_date date) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  pos_total numeric;
  clinical_total numeric;
  export_total numeric;
  export_count bigint;
  incomplete_count bigint;
  invalid_revenue_count bigint;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được tổng hợp Food Cost';
  end if;
  if p_date is null or not isfinite(p_date) then raise exception 'Ngày báo cáo không hợp lệ'; end if;
  select coalesce(sum(total_gross_amount), 0), count(*) filter (where total_gross_amount is null or total_gross_amount < 0)
    into pos_total, invalid_revenue_count
    from public.sales_transactions
    where status = 'COMPLETED'
      and created_at >= (p_date::timestamp at time zone 'Asia/Ho_Chi_Minh')
      and created_at < ((p_date + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh');
  if invalid_revenue_count > 0 then raise exception 'Doanh thu POS chưa đầy đủ'; end if;
  select coalesce(sum(total_price), 0), count(*) filter (where total_price is null or total_price < 0)
    into clinical_total, invalid_revenue_count
    from public.hnm_therapeutic_orders
    where lower(coalesce(status, '')) = 'completed' and order_date = p_date;
  if invalid_revenue_count > 0 then raise exception 'Doanh thu SABL chưa đầy đủ'; end if;
  select count(*), count(*) filter (where total_value is null or total_value <= 0), sum(total_value)
    into export_count, incomplete_count, export_total
    from public.stock_exports where export_date = p_date;
  if pos_total + clinical_total <= 0 then raise exception 'Không có doanh thu hợp lệ trong ngày; không thể tính Food Cost'; end if;
  if export_count = 0 or incomplete_count > 0 then
    raise exception 'Thiếu phiếu xuất hoặc giá trị phiếu xuất chưa đầy đủ; không thể xác định giá vốn';
  end if;
  return jsonb_build_object(
    'report_date', p_date, 'pos_revenue', pos_total::text,
    'clinical_revenue', clinical_total::text, 'revenue', (pos_total + clinical_total)::text,
    'cost', export_total::text, 'export_count', export_count
  );
end $$;


ALTER FUNCTION public.fn_food_cost_source_summary(p_date date) OWNER TO postgres;

--
-- Name: fn_get_dish_bom_snapshot(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_get_dish_bom_snapshot() RETURNS jsonb
    LANGUAGE plpgsql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  snapshot jsonb;
  exceeds_limit boolean;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập để xem BOM';
  end if;

  with
  dish_rows as materialized (
    select id as dish_id, dish_name, name from public.dishes order by id limit 100001
  ),
  ingredient_rows as materialized (
    select ingredient_id, item_name, unit from public.ingredients order by ingredient_id limit 100001
  ),
  version_rows as materialized (
    select id, dish_id, version, status, created_by, created_at, approved_by, approved_at
      from public.dish_bom_versions order by id limit 100001
  ),
  item_rows as materialized (
    select bom_version_id, ingredient_id, quantity_per_serving, unit, waste_percent
      from public.dish_bom_items order by bom_version_id, ingredient_id limit 100001
  ),
  aggregates as (
    select
      (select count(*) from dish_rows) as dish_count,
      (select count(*) from ingredient_rows) as ingredient_count,
      (select count(*) from version_rows) as version_count,
      (select count(*) from item_rows) as item_count
  )
  select greatest(dish_count, ingredient_count, version_count, item_count) > 100000,
         case when greatest(dish_count, ingredient_count, version_count, item_count) <= 100000
           then jsonb_build_object(
             'dishes', (select coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) from dish_rows d),
             'ingredients', (select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from ingredient_rows i),
             'versions', (select coalesce(jsonb_agg(to_jsonb(v)), '[]'::jsonb) from version_rows v),
             'items', (select coalesce(jsonb_agg(to_jsonb(b)), '[]'::jsonb) from item_rows b)
           )
         end
    into exceeds_limit, snapshot
    from aggregates;

  if exceeds_limit then
    raise exception 'Danh sách BOM vượt giới hạn tải an toàn; cần phân trang theo nghiệp vụ';
  end if;
  return snapshot;
end;
$$;


ALTER FUNCTION public.fn_get_dish_bom_snapshot() OWNER TO postgres;

--
-- Name: fn_guard_supplier_price_write(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_guard_supplier_price_write() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if not public.fn_can_manage_supplier_prices() then
    raise exception 'Chỉ TQL_DU_AN hoặc KE_TOAN_DU_AN được thay đổi đơn giá nhà cung cấp';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;


ALTER FUNCTION public.fn_guard_supplier_price_write() OWNER TO postgres;

--
-- Name: fn_list_food_cost_reports(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_list_food_cost_reports() RETURNS TABLE(id uuid, kitchen text, report_date date, actual_cost text, revenue text, status text)
    LANGUAGE sql STABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select r.id,r.kitchen,r.report_date,r.actual_cost::text,r.revenue::text,r.status
  from public.hnm_food_cost_reports r order by r.created_at desc limit 100;
$$;


ALTER FUNCTION public.fn_list_food_cost_reports() OWNER TO postgres;

--
-- Name: fn_list_pos_devices(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_list_pos_devices() RETURNS SETOF public.hnm_pos_devices
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ quản trị viên được xem danh mục thiết bị POS';
  end if;
  return query select * from public.hnm_pos_devices order by registered_at, id;
end;
$$;


ALTER FUNCTION public.fn_list_pos_devices() OWNER TO postgres;

--
-- Name: hnm_visual_quiz_questions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_visual_quiz_questions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    prompt text NOT NULL,
    options text[] NOT NULL,
    correct_index integer NOT NULL,
    revision integer DEFAULT 1 NOT NULL,
    archived_at timestamp with time zone,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_visual_quiz_questions_correct_index_check CHECK (((correct_index >= 0) AND (correct_index <= 3)))
);


ALTER TABLE public.hnm_visual_quiz_questions OWNER TO postgres;

--
-- Name: fn_list_visual_quiz_questions(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_list_visual_quiz_questions() RETURNS SETOF public.hnm_visual_quiz_questions
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được xem ngân hàng câu hỏi Visual A1';
  end if;
  return query select * from public.hnm_visual_quiz_questions order by created_at, id;
end $$;


ALTER FUNCTION public.fn_list_visual_quiz_questions() OWNER TO postgres;

--
-- Name: fn_manage_training_catalog(uuid, uuid, integer, text, text, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_manage_training_catalog(p_key uuid, p_id uuid, p_revision integer, p_title text, p_description text, p_archive boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  item public.hnm_training_catalog;
  previous public.hnm_training_catalog_changes;
  request jsonb;
  result jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được quản lý danh mục đào tạo';
  end if;
  if p_key is null or p_id is null or p_revision is null or p_revision < 1
    or p_archive is null or p_title is null or p_description is null
    or length(btrim(p_title)) not between 1 and 200
    or length(btrim(p_description)) not between 1 and 4000 then
    raise exception 'Thông tin danh mục đào tạo không hợp lệ';
  end if;
  request := jsonb_build_object('id', p_id, 'revision', p_revision, 'title', btrim(p_title),
    'description', btrim(p_description), 'archive', p_archive);
  perform pg_advisory_xact_lock(36, hashtext(p_key::text));
  select * into previous from public.hnm_training_catalog_changes where idempotency_key = p_key;
  if found then
    if previous.actor_id <> auth.uid() or previous.request <> request then
      raise exception 'Khóa chống trùng đã được dùng cho thay đổi khác';
    end if;
    return previous.result;
  end if;
  select * into item from public.hnm_training_catalog where id = p_id for update;
  if not found then raise exception 'Không tìm thấy danh mục đào tạo'; end if;
  if item.revision <> p_revision or item.archived_at is not null then
    raise exception 'Danh mục đã thay đổi hoặc đã lưu trữ; tải lại trước khi sửa';
  end if;
  update public.hnm_training_catalog
    set title = btrim(p_title), description = btrim(p_description),
        revision = revision + 1,
        archived_at = case when p_archive then clock_timestamp() else null end
    where id = p_id returning * into item;
  result := to_jsonb(item);
  insert into public.hnm_training_catalog_changes(idempotency_key, item_id, actor_id, request, result)
    values(p_key, p_id, auth.uid(), request, result);
  return result;
end $$;


ALTER FUNCTION public.fn_manage_training_catalog(p_key uuid, p_id uuid, p_revision integer, p_title text, p_description text, p_archive boolean) OWNER TO postgres;

--
-- Name: fn_management_sources(date, date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_management_sources(p_start date, p_end date) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') <> 'ADMIN' then raise exception 'Chỉ ADMIN được xem dữ liệu báo cáo quản trị'; end if;
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_end < p_start or p_end-p_start > 30 then raise exception 'Khoảng báo cáo không hợp lệ'; end if;
  return jsonb_build_object(
    'ncr', (select coalesce(jsonb_agg(jsonb_build_object('supplier_id',supplier_id,'report_code',report_code,'incident_date',incident_date) order by incident_date,id),'[]'::jsonb) from public.hnm_supplier_ncr where incident_date between p_start and p_end),
    'incidents', (select coalesce(jsonb_agg(jsonb_build_object('id',id,'incident_type',incident_type,'detected_at',detected_at,'status',status) order by detected_at,id),'[]'::jsonb) from public.hnm_food_safety_incidents where detected_at >= (p_start::timestamp at time zone 'Asia/Ho_Chi_Minh') and detected_at < ((p_end+1)::timestamp at time zone 'Asia/Ho_Chi_Minh'))
  );
end $$;


ALTER FUNCTION public.fn_management_sources(p_start date, p_end date) OWNER TO postgres;

--
-- Name: fn_management_waste_summary(date, date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_management_waste_summary(p_start date, p_end date) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare result jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được xem tổng hợp hao hụt';
  end if;
  if p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end)
    or p_end < p_start or p_end - p_start > 30 then
    raise exception 'Khoảng báo cáo không hợp lệ';
  end if;
  select jsonb_build_object(
    'total_records', count(*),
    'converted_records', count(*) filter (where unit_key in ('kg','g') and quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity')),
    'excluded_records', count(*) filter (where unit_key not in ('kg','g') or unit_key is null or quantity is null or quantity <= 0 or quantity::text in ('NaN','Infinity','-Infinity')),
    'converted_kg', coalesce(sum(case when quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity') and unit_key = 'kg' then quantity
      when quantity > 0 and quantity::text not in ('NaN','Infinity','-Infinity') and unit_key = 'g' then quantity / 1000 else 0 end), 0)
  ) into result
  from (select quantity, lower(btrim(unit)) as unit_key from public.waste_records
    where record_date between p_start and p_end and archived_at is null) records;
  return result;
end $$;


ALTER FUNCTION public.fn_management_waste_summary(p_start date, p_end date) OWNER TO postgres;

--
-- Name: fn_master02_guard_details(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_master02_guard_details() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare status_value text;
begin
  if tg_op <> 'INSERT' then
    select status into status_value from public.purchase_orders where po_id = old.po_id for update;
    if not found and tg_op = 'DELETE' then return old; end if;
    if status_value is distinct from 'DRAFT' then raise exception 'Master 02: Không được sửa chi tiết PO đã phát hành'; end if;
  end if;
  if tg_op <> 'DELETE' then
    select status into status_value from public.purchase_orders where po_id = new.po_id for update;
    if status_value is distinct from 'DRAFT' then raise exception 'Master 02: Chỉ được thêm chi tiết vào PO nháp'; end if;
    return new;
  end if;
  return old;
end $$;


ALTER FUNCTION public.fn_master02_guard_details() OWNER TO postgres;

--
-- Name: fn_master02_guard_header(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_master02_guard_header() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if tg_op = 'INSERT' then
    if new.status in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT') then
      raise exception 'MISSING_CORE_PO_DATA: Phải tạo PO nháp có chi tiết Master 02 trước khi phát hành';
    end if;
    return new;
  end if;
  if old.status in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT')
    and (new.status not in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT') or new.supplier_id is distinct from old.supplier_id
      or new.total_amount is distinct from old.total_amount or new.order_date is distinct from old.order_date or new.po_code is distinct from old.po_code) then
    raise exception 'Master 02: Không được sửa thông tin hoặc đưa PO đã phát hành về nháp';
  end if;
  if new.status in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT')
    and old.status not in ('SENT', 'ISSUED', 'RECEIVED', 'COMPLETED', 'COMPLETED_IMPORT') then
    if not exists (select 1 from public.purchase_order_details where po_id = new.po_id) then
      raise exception 'MISSING_CORE_PO_DATA: PO chưa có chi tiết';
    end if;
    if exists (
      select 1 from public.purchase_order_details d where d.po_id = new.po_id
      and (d.quantity is distinct from public.fn_master02_quantity(d.clean_norm_per_serving, d.estimated_servings, d.recovery_rate, d.approved_buffer_rate, d.package_size))
    ) then
      raise exception 'Master 02: Số lượng không khớp công thức';
    end if;
  end if;
  return new;
end $$;


ALTER FUNCTION public.fn_master02_guard_header() OWNER TO postgres;

--
-- Name: fn_master02_quantity(numeric, numeric, numeric, numeric, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_master02_quantity(p_norm numeric, p_servings numeric, p_recovery numeric, p_buffer numeric, p_package numeric) RETURNS numeric
    LANGUAGE plpgsql IMMUTABLE
    AS $$
declare numerator numeric; denominator numeric;
begin
  if p_norm is null or p_servings is null or p_recovery is null
    or p_norm::text in ('NaN','Infinity','-Infinity') or p_servings::text in ('NaN','Infinity','-Infinity') or p_recovery::text in ('NaN','Infinity','-Infinity')
    or p_norm <= 0 or p_servings <= 0 or p_recovery <= 0 then
    raise exception 'MISSING_CORE_PO_DATA: Cần định mức sạch, số suất và tỷ lệ thu hồi lớn hơn 0';
  end if;
  if p_recovery > 1 or p_buffer is null or p_package is null
    or p_buffer::text in ('NaN','Infinity','-Infinity') or p_package::text in ('NaN','Infinity','-Infinity')
    or p_buffer < 0 or p_package <= 0 then
    raise exception 'Master 02: Tỷ lệ thu hồi, hệ số bù hoặc quy cách đóng gói không hợp lệ';
  end if;
  if greatest(scale(p_norm), scale(p_servings), scale(p_recovery), scale(p_buffer), scale(p_package)) > 8
    or greatest(p_norm, p_servings, p_buffer, p_package) >= 1000000000000 then
    raise exception 'Master 02: Giá trị quá lớn hoặc vượt quá 8 chữ số thập phân';
  end if;
  numerator := p_norm * p_servings * (1 + p_buffer);
  denominator := p_recovery * p_package;
  return (div(numerator, denominator) + case when mod(numerator, denominator) > 0 then 1 else 0 end) * p_package;
end $$;


ALTER FUNCTION public.fn_master02_quantity(p_norm numeric, p_servings numeric, p_recovery numeric, p_buffer numeric, p_package numeric) OWNER TO postgres;

--
-- Name: ccp_soft_gate_overrides; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ccp_soft_gate_overrides (
    override_id uuid DEFAULT gen_random_uuid() NOT NULL,
    batch_id uuid NOT NULL,
    gate_type text NOT NULL,
    recorded_value jsonb NOT NULL,
    override_reason text NOT NULL,
    authorized_by uuid NOT NULL,
    authorized_role text NOT NULL,
    idempotency_key uuid NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT ccp_soft_gate_overrides_authorized_role_check CHECK ((authorized_role = ANY (ARRAY['ADMIN'::text, 'CHEF'::text]))),
    CONSTRAINT ccp_soft_gate_overrides_gate_type_check CHECK ((gate_type = ANY (ARRAY['THREE_STEP_CHECK'::text, 'CCP_TEMPERATURE'::text]))),
    CONSTRAINT ccp_soft_gate_overrides_override_reason_check CHECK ((char_length(TRIM(BOTH FROM override_reason)) >= 10))
);


ALTER TABLE public.ccp_soft_gate_overrides OWNER TO postgres;

--
-- Name: fn_override_batch_qa_gate(uuid, text, text, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_override_batch_qa_gate(p_batch_id uuid, p_gate_type text, p_override_reason text, p_idempotency_key uuid) RETURNS public.ccp_soft_gate_overrides
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  result public.ccp_soft_gate_overrides;
  actor_role text;
  qa_snapshot jsonb;
  gate_failed boolean;
begin
  actor_role := public.get_user_role(auth.uid());
  if auth.uid() is null or coalesce(actor_role, '') not in ('ADMIN', 'CHEF') then
    raise exception 'Chỉ ADMIN hoặc CHEF được mở khóa tạm thời';
  end if;
  if p_idempotency_key is null
     or p_batch_id is null
     or p_gate_type is null
     or p_gate_type not in ('THREE_STEP_CHECK', 'CCP_TEMPERATURE')
     or char_length(trim(coalesce(p_override_reason, ''))) < 10 then
    raise exception 'Thiếu dữ liệu hoặc lý do mở khóa hợp lệ (tối thiểu 10 ký tự)';
  end if;

  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result from public.ccp_soft_gate_overrides
   where idempotency_key = p_idempotency_key;
  if found then
    if result.batch_id is distinct from p_batch_id
       or result.gate_type is distinct from p_gate_type
       or result.override_reason is distinct from trim(p_override_reason) then
      raise exception 'Idempotency key đã được dùng cho một yêu cầu mở khóa khác';
    end if;
    return result;
  end if;

  if not exists (
    select 1 from public.production_batches
     where batch_id = p_batch_id
       and status in ('PENDING', 'PREPARING', 'PACKAGED')
  ) then
    raise exception 'Chỉ có thể mở khóa cho mẻ sản xuất đang hoạt động';
  end if;

  if p_gate_type = 'CCP_TEMPERATURE' then
    select jsonb_build_object(
      'compliant', coalesce(latest.is_compliant, false),
      'recorded_value', latest.recorded_value,
      'recorded_at', latest.created_at
    ), not coalesce(latest.is_compliant, false) into qa_snapshot, gate_failed
    from public.production_batches batch
    left join lateral (
      select log.is_compliant, log.recorded_value, log.created_at
      from public.hnm_ccp_logs log
      where log.production_batch_id = batch.batch_id
        and log.checkpoint_name = 'Nhiệt độ tâm thức ăn (Nấu chín)'
        and log.created_at >= batch.created_at
      order by log.created_at desc
      limit 1
    ) latest on true
    where batch.batch_id = p_batch_id;
  else
    with latest_by_step as (
      select distinct on (step_type) step_type, status, expiry_time
      from public.hnm_three_step_inspections
      where production_batch_id = p_batch_id
      order by step_type, created_at desc
    )
    select jsonb_build_object(
      'valid_steps', coalesce(array_agg(step_type order by step_type)
        filter (where status = 'Storing' and expiry_time > now()), array[]::smallint[]),
      'step_count', count(*)
        filter (where status = 'Storing' and expiry_time > now())
    ), count(*) filter (where status = 'Storing' and expiry_time > now()) < 3
      into qa_snapshot, gate_failed
    from latest_by_step;
  end if;

  if not gate_failed then
    raise exception 'Không thể mở khóa: chốt QA này đã đạt yêu cầu';
  end if;

  insert into public.ccp_soft_gate_overrides (
    batch_id, gate_type, recorded_value, override_reason,
    authorized_by, authorized_role, idempotency_key, expires_at
  ) values (
    p_batch_id, p_gate_type, coalesce(qa_snapshot, '{}'::jsonb), trim(p_override_reason),
    auth.uid(), actor_role, p_idempotency_key, now() + interval '30 minutes'
  ) returning * into result;
  return result;
end;
$$;


ALTER FUNCTION public.fn_override_batch_qa_gate(p_batch_id uuid, p_gate_type text, p_override_reason text, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_pos_sync_status(date, smallint); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_pos_sync_status(p_date date, p_floor smallint) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
      declare device_count bigint; synced_count bigint;
      begin
        if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','CASHIER','FINANCE') then
          raise exception 'Không có quyền xem trạng thái đồng bộ POS';
        end if;
        if p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4) then
          raise exception 'Ngày hoặc tầng POS không hợp lệ';
        end if;
        select count(*), count(*) filter (where s.synced)
          into device_count, synced_count from public.hnm_pos_devices d
          left join public.hnm_pos_device_sync_status s on s.device_id = d.id and s.shift_date = p_date
          where d.floor = p_floor and d.registered_at < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh');
        return jsonb_build_object('devices',device_count,'synced',synced_count,'close_available',false);
      end $$;


ALTER FUNCTION public.fn_pos_sync_status(p_date date, p_floor smallint) OWNER TO postgres;

--
-- Name: fn_prepare_therapeutic_orders_bom_fefo(uuid, uuid[], uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_prepare_therapeutic_orders_bom_fefo(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) RETURNS uuid[]
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
  select public.fn_update_therapeutic_order_status(p_batch_id, p_order_ids, 'PREPARING', p_idempotency_key);
$$;


ALTER FUNCTION public.fn_prepare_therapeutic_orders_bom_fefo(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_prevent_safety_record_delete(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_prevent_safety_record_delete() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  raise exception 'Không được xóa vật lý hồ sơ an toàn; sử dụng lưu trữ mềm';
end $$;


ALTER FUNCTION public.fn_prevent_safety_record_delete() OWNER TO postgres;

--
-- Name: fn_process_export(text, date, text, text, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_process_export(p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_export_id uuid;
  v_item jsonb;
  v_ingredient_id text;
  v_quantity numeric;
  v_remaining numeric;
  v_batch record;
  v_available numeric;
  v_taken numeric;
  v_export_value numeric := 0;
begin
  if auth.uid() is null then raise exception 'Yêu cầu đăng nhập'; end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_quantity := nullif(v_item->>'quantity', '')::numeric;
    if nullif(btrim(v_ingredient_id), '') is null or coalesce(v_quantity, 0) <= 0 then
      raise exception 'Nguyên liệu hoặc số lượng không hợp lệ';
    end if;
    select coalesce(sum(qty), 0) into v_available
    from public.inventory_batches
    where ingredient_id = v_ingredient_id and qty > 0
      and (expiry_date is null or expiry_date >= p_export_date);
    if v_available < v_quantity then
      raise exception 'Không đủ tồn khả dụng FEFO cho nguyên liệu %', v_ingredient_id;
    end if;
  end loop;

  insert into public.stock_exports (
    export_code, export_date, export_type, notes, items, created_by, total_value
  ) values (
    p_export_code, p_export_date, p_export_type, p_notes, p_items, auth.uid(), 0
  ) returning id into v_export_id;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_remaining := nullif(v_item->>'quantity', '')::numeric;
    for v_batch in
      select id, qty, coalesce(unit_cost, 0) unit_cost
      from public.inventory_batches
      where ingredient_id = v_ingredient_id and qty > 0
        and (expiry_date is null or expiry_date >= p_export_date)
      order by expiry_date asc nulls last, received_at asc, id asc
      for update
    loop
      exit when v_remaining <= 0;
      v_taken := least(v_remaining, v_batch.qty);
      v_export_value := v_export_value + v_taken * v_batch.unit_cost;
      update public.inventory_batches set qty = qty - v_taken where id = v_batch.id;
      v_remaining := v_remaining - v_taken;
    end loop;

    update public.ingredients
    set stock_quantity = greatest(coalesce(stock_quantity, 0) - nullif(v_item->>'quantity', '')::numeric, 0)
    where ingredient_id = v_ingredient_id;
  end loop;

  update public.stock_exports set total_value = v_export_value where id = v_export_id;
  return v_export_id;
end;
$$;


ALTER FUNCTION public.fn_process_export(p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb) OWNER TO postgres;

--
-- Name: fn_process_export_fefo_internal(uuid, text, date, text, text, jsonb, text[]); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_process_export_fefo_internal(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  actor uuid := auth.uid();
  previous public.fefo_export_requests%rowtype;
  item jsonb;
  normalized jsonb;
  normalized_warehouses text[];
  ing_id uuid;
  qty numeric;
  remaining numeric;
  taken numeric;
  batch record;
  summary_qty numeric;
  v_total_value numeric := 0;
  v_export_id uuid;
begin
  if actor is null then
    raise exception 'Không xác định được người xuất kho FEFO';
  end if;
  if p_idempotency_key is null or nullif(btrim(p_export_code), '') is null
    or p_export_date is null or p_export_type is null
    or p_export_type not in ('INTERNAL_B1', 'TRANSFER_T1', 'TRANSFER_T4', 'WASTE')
    or jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Thông tin phiếu xuất không hợp lệ';
  end if;
  if jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 500 then
    raise exception 'Phiếu xuất phải có từ 1 đến 500 dòng nguyên liệu';
  end if;
  if coalesce(cardinality(p_warehouses), 0) = 0 or cardinality(p_warehouses) > 20
    or exists (select 1 from unnest(p_warehouses) w where w is null or btrim(w) = '') then
    raise exception 'Phải chỉ định các kho xuất hợp lệ';
  end if;
  select array_agg(distinct name order by name) into normalized_warehouses
    from (
      select case btrim(w)
        when 'HAM_B1' then 'Hầm B1'
        when 'KHO_SOP' then 'Kho SOP'
        when 'KHO_CHIA' then 'Kho chia suất'
        else btrim(w)
      end as name from unnest(p_warehouses) w
    ) mapped;
  for item in select value from jsonb_array_elements(p_items) loop
    if jsonb_typeof(item) is distinct from 'object'
      or jsonb_typeof(item->'ingredient_id') is distinct from 'string'
      or jsonb_typeof(item->'quantity') is distinct from 'number' then
      raise exception 'Dòng xuất kho không hợp lệ';
    end if;
    begin
      ing_id := (item->>'ingredient_id')::uuid;
    exception when others then
      raise exception 'Mã nguyên liệu không phải định dạng UUID hợp lệ';
    end;
    if ing_id is null then
      raise exception 'Mã nguyên liệu không hợp lệ';
    end if;
    qty := (item->>'quantity')::numeric;
    if qty <= 0 or qty >= 1000000000000 or trunc(qty, 3) <> qty then
      raise exception 'Số lượng xuất phải dương và tối đa 3 chữ số thập phân';
    end if;
  end loop;

  select jsonb_agg(jsonb_build_object('ingredient_id', ingredient_id, 'quantity', quantity)
    order by ingredient_id)
    into normalized
  from (
    select (value->>'ingredient_id')::uuid as ingredient_id,
           sum((value->>'quantity')::numeric) as quantity
    from jsonb_array_elements(p_items) group by (value->>'ingredient_id')::uuid
  ) grouped;

  perform pg_advisory_xact_lock(73, hashtext(p_idempotency_key::text));
  select * into previous from public.fefo_export_requests where idempotency_key = p_idempotency_key;
  if found then
    if previous.created_by is distinct from actor
      or previous.export_code is distinct from btrim(p_export_code)
      or previous.export_date is distinct from p_export_date
      or previous.export_type is distinct from p_export_type
      or previous.notes is distinct from p_notes
      or previous.warehouses is distinct from normalized_warehouses
      or previous.items is distinct from normalized then
      raise exception 'Khóa chống trùng đã được dùng cho phiếu xuất khác';
    end if;
    return previous.export_id;
  end if;

  insert into public.stock_exports(export_code, export_date, export_type, notes, items, created_by, total_value)
    values (btrim(p_export_code), p_export_date, p_export_type, p_notes, normalized, actor, 0)
    returning id into v_export_id;

  for item in select value from jsonb_array_elements(normalized) loop
    ing_id := (item->>'ingredient_id')::uuid;
    qty := (item->>'quantity')::numeric;
    select stock_quantity into summary_qty from public.ingredients where ingredient_id = ing_id for update;
    if not found or summary_qty is null or summary_qty < qty then
      raise exception 'Nguyên liệu % không tồn tại hoặc tồn tổng không đủ', ing_id;
    end if;
    remaining := qty;
    for batch in
      select b.id, b.qty, b.unit_cost, b.expiry_date from public.inventory_batches b
      where b.ingredient_id = ing_id and b.qty > 0 and b.warehouse = any(normalized_warehouses)
        and (b.expiry_date is null or b.expiry_date >= greatest(current_date, p_export_date))
      order by b.expiry_date asc nulls last, b.received_at asc nulls last, b.id asc
      for update
    loop
      exit when remaining <= 0;
      if batch.unit_cost is null or batch.unit_cost < 0 then
        raise exception 'Lô % thiếu đơn giá hợp lệ', batch.id;
      end if;
      taken := least(remaining, batch.qty);
      update public.inventory_batches b set qty = b.qty - taken where b.id = batch.id;
      insert into public.fefo_export_allocations(export_id, batch_id, ingredient_id, quantity, unit_cost, expiry_date)
        values (v_export_id, batch.id, ing_id, taken, batch.unit_cost, batch.expiry_date);
      v_total_value := v_total_value + taken * batch.unit_cost;
      remaining := remaining - taken;
    end loop;
    if remaining > 0 then
      raise exception 'Không đủ tồn lô khả dụng FEFO cho nguyên liệu %', ing_id;
    end if;
    update public.ingredients set stock_quantity = stock_quantity - qty where ingredient_id = ing_id;
  end loop;

  update public.stock_exports set total_value = round(v_total_value, 2)
    where id = v_export_id;
  insert into public.fefo_export_requests(idempotency_key, created_by, export_id, export_code, export_date, export_type, notes, warehouses, items)
    values (p_idempotency_key, actor, v_export_id, btrim(p_export_code), p_export_date, p_export_type, p_notes, normalized_warehouses, normalized);
  return v_export_id;
end;
$$;


ALTER FUNCTION public.fn_process_export_fefo_internal(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) OWNER TO postgres;

--
-- Name: fn_process_export_fefo_v2(uuid, text, date, text, text, jsonb, text[]); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_process_export_fefo_v2(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
    v_item jsonb;
    v_ingredient_id text;
    v_qty numeric;
    v_warehouse text;
    v_current_qty numeric;
    v_batch_record record;
    v_remaining_to_deduct numeric;
BEGIN
    v_warehouse := p_warehouses[1];

    -- Duyệt qua từng nguyên liệu để trừ kho
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_ingredient_id := (v_item->>'ingredient_id')::text;
        v_qty := (v_item->>'quantity')::numeric;

        SELECT stock_quantity INTO v_current_qty FROM public.ingredients WHERE ingredient_id = v_ingredient_id;
        IF v_current_qty < v_qty THEN
            RAISE EXCEPTION 'Không đủ tồn kho cho NVL %. (Hiện có: %, Yêu cầu: %)', v_ingredient_id, v_current_qty, v_qty;
        END IF;

        v_remaining_to_deduct := v_qty;
        
        -- Trừ theo lô FEFO
        FOR v_batch_record IN 
            SELECT id, qty FROM public.inventory_batches 
            WHERE ingredient_id = v_ingredient_id AND warehouse = v_warehouse AND qty > 0
            ORDER BY expiry_date ASC
        LOOP
            IF v_remaining_to_deduct <= 0 THEN EXIT; END IF;
            
            IF v_batch_record.qty >= v_remaining_to_deduct THEN
                UPDATE public.inventory_batches SET qty = qty - v_remaining_to_deduct WHERE id = v_batch_record.id;
                v_remaining_to_deduct := 0;
            ELSE
                UPDATE public.inventory_batches SET qty = 0 WHERE id = v_batch_record.id;
                v_remaining_to_deduct := v_remaining_to_deduct - v_batch_record.qty;
            END IF;
        END LOOP;

        IF v_remaining_to_deduct > 0 THEN
            RAISE EXCEPTION 'Lỗi dữ liệu: Tồn kho tổng đủ nhưng tồn theo Lô không đủ cho NVL %', v_ingredient_id;
        END IF;

        UPDATE public.ingredients 
        SET stock_quantity = stock_quantity - v_qty
        WHERE ingredient_id = v_ingredient_id;
    END LOOP;

    -- Lưu phiếu xuất KÈM THEO items chi tiết
    INSERT INTO public.stock_exports (export_code, export_date, export_type, notes, items, created_at)
    VALUES (p_export_code, p_export_date, p_export_type, p_notes, p_items, NOW());

    RETURN jsonb_build_object('success', true, 'export_code', p_export_code);
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'message', SQLERRM);
END;
$$;


ALTER FUNCTION public.fn_process_export_fefo_v2(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) OWNER TO postgres;

--
-- Name: fn_receive_ingredient_batch(text, text, numeric, date, numeric, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_receive_ingredient_batch(p_ingredient_id text, p_batch_code text DEFAULT NULL::text, p_quantity numeric DEFAULT NULL::numeric, p_expiry_date date DEFAULT NULL::date, p_unit_cost numeric DEFAULT 0, p_received_at timestamp with time zone DEFAULT now()) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_batch_id uuid;
  v_code text;
  v_name text;
  v_unit text;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;
  if coalesce(p_quantity, 0) <= 0 then
    raise exception 'Số lượng nhập không hợp lệ';
  end if;

  select coalesce(nullif(item_name, ''), nullif(ingredient_name, ''), p_ingredient_id::text),
         coalesce(nullif(unit, ''), nullif(unit_of_measure, ''), 'đơn vị')
    into v_name, v_unit
  from public.ingredients
  where ingredient_id = p_ingredient_id;
  if v_name is null then
    raise exception 'Không tìm thấy nguyên liệu';
  end if;

  v_code := nullif(trim(coalesce(p_batch_code, '')), '');
  if v_code is null then
    v_code := 'LOT-' || to_char(now(), 'YYMMDDHH24MISS') || '-' || substr(gen_random_uuid()::text, 1, 6);
  end if;

  insert into public.inventory_batches (
    name, batch_code, warehouse, ingredient_id, qty, unit, cost, expiry_date, unit_cost, received_at
  ) values (
    v_name, v_code, 'Hầm B1', p_ingredient_id, p_quantity, v_unit, coalesce(p_unit_cost, 0), p_expiry_date, coalesce(p_unit_cost, 0), coalesce(p_received_at, now())
  ) returning id into v_batch_id;

  update public.ingredients
  set stock_quantity = coalesce(stock_quantity, 0) + p_quantity
  where ingredient_id = p_ingredient_id;

  return v_batch_id;
end;
$$;


ALTER FUNCTION public.fn_receive_ingredient_batch(p_ingredient_id text, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) OWNER TO postgres;

--
-- Name: fn_receive_ingredient_batch_v2(uuid, uuid, text, numeric, date, numeric, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_receive_ingredient_batch_v2(p_idempotency_key uuid, p_ingredient_id uuid, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  actor uuid := auth.uid();
  previous public.ingredient_receipt_requests%rowtype;
  ingredient public.ingredients%rowtype;
  code text := nullif(btrim(p_batch_code), '');
  batch_id uuid;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'WAREHOUSE') then
    raise exception 'Không có quyền nhập kho nguyên liệu';
  end if;
  if p_idempotency_key is null or p_ingredient_id is null or p_quantity is null
    or p_quantity <= 0 or p_quantity >= 1000000000000 or trunc(p_quantity, 3) <> p_quantity
    or p_expiry_date is null or p_unit_cost is null or p_unit_cost < 0
    or p_unit_cost >= 1000000000000 or trunc(p_unit_cost, 2) <> p_unit_cost
    or p_received_at is null or not isfinite(p_received_at) or not isfinite(p_expiry_date)
    or length(code) > 50 then
    raise exception 'Thông tin nhập kho không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(74, hashtext(p_idempotency_key::text));
  select * into previous from public.ingredient_receipt_requests where idempotency_key = p_idempotency_key;
  if found then
    if previous.created_by is distinct from actor
      or previous.ingredient_id is distinct from p_ingredient_id
      or previous.batch_code is distinct from code
      or previous.quantity is distinct from p_quantity
      or previous.expiry_date is distinct from p_expiry_date
      or previous.unit_cost is distinct from p_unit_cost
      or previous.received_at is distinct from p_received_at then
      raise exception 'Khóa chống trùng đã được dùng cho lần nhập khác';
    end if;
    return previous.batch_id;
  end if;
  if p_expiry_date < current_date then
    raise exception 'Không thể nhập lô đã hết hạn';
  end if;

  select * into ingredient from public.ingredients where ingredient_id = p_ingredient_id for update;
  if not found or nullif(btrim(ingredient.item_name), '') is null
    or nullif(btrim(ingredient.unit), '') is null or ingredient.stock_quantity is null then
    raise exception 'Nguyên liệu không tồn tại hoặc thiếu tên, đơn vị, tồn kho hợp lệ';
  end if;
  insert into public.inventory_batches (
    name, batch_code, warehouse, ingredient_id, qty, unit, cost, expiry_date, unit_cost, received_at
  ) values (
    ingredient.item_name, coalesce(code, 'LOT-' || p_idempotency_key::text), 'Hầm B1',
    p_ingredient_id, p_quantity, ingredient.unit, p_unit_cost, p_expiry_date, p_unit_cost, p_received_at
  ) returning id into batch_id;

  update public.ingredients set stock_quantity = stock_quantity + p_quantity
    where ingredient_id = p_ingredient_id;
  insert into public.ingredient_receipt_requests(
    idempotency_key, created_by, ingredient_id, batch_id, batch_code, quantity, expiry_date, unit_cost, received_at
  ) values (p_idempotency_key, actor, p_ingredient_id, batch_id, code, p_quantity, p_expiry_date, p_unit_cost, p_received_at);
  return batch_id;
end;
$$;


ALTER FUNCTION public.fn_receive_ingredient_batch_v2(p_idempotency_key uuid, p_ingredient_id uuid, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) OWNER TO postgres;

--
-- Name: fn_receive_po_and_create_debt(text, text, numeric, jsonb, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_receive_po_and_create_debt(p_po_id text, p_supplier_id text, p_total_amount numeric, p_items jsonb, p_warehouse text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
    v_item JSONB;
    v_product_id UUID; 
    v_qty NUMERIC;
BEGIN
    -- 1. Tạo bản ghi Công nợ
    INSERT INTO public.supplier_debts (supplier_id, po_id, amount, status, note)
    VALUES (p_supplier_id, p_po_id, p_total_amount, 'UNPAID', 'Ghi nhận nợ từ đơn nhập kho ' || p_po_id);

    -- 2. Duyệt qua từng sản phẩm trong PO để nhập kho
    FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_product_id := (v_item->>'product_id')::uuid; 
        v_qty := (v_item->>'quantity')::numeric;

        -- 3. Ghi log giao dịch kho
        INSERT INTO public.hnm_inventory_transactions 
            (product_id, transaction_type, quantity, note, supplier_id)
        VALUES 
            (v_product_id, 'IN', v_qty, 'Nhập hàng theo PO: ' || p_po_id, p_supplier_id);

        -- 4. Cộng dồn số lượng vào bảng products
        UPDATE public.products
        SET stock_quantity = COALESCE(stock_quantity, 0) + v_qty
        WHERE id = v_product_id;
    END LOOP;

    -- 5. Cập nhật trạng thái PO thành 'RECEIVED' (Đã nhận)
    UPDATE public.purchase_orders
    SET status = 'RECEIVED'
    WHERE po_id = p_po_id::uuid;

    RETURN jsonb_build_object('success', true, 'message', 'Nhập kho và tạo công nợ thành công!');
EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('success', false, 'message', SQLERRM);
END;
$$;


ALTER FUNCTION public.fn_receive_po_and_create_debt(p_po_id text, p_supplier_id text, p_total_amount numeric, p_items jsonb, p_warehouse text) OWNER TO postgres;

--
-- Name: fn_receive_purchase_order(uuid, jsonb, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_receive_purchase_order(p_po_id uuid, p_received_items jsonb, p_idempotency_key text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_po_id uuid;
  v_po_status text;
  v_existing_key text;
  v_item jsonb;
  v_order_item record;
  v_ingredient_id text;
  v_qty numeric;
  v_ordered_qty numeric;
  v_received_qty numeric;
  v_unit_cost numeric;
  v_batch_code text;
  v_expiry_date date;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;
  if nullif(trim(p_idempotency_key), '') is null then
    raise exception 'Thiếu khóa idempotency cho giao dịch nhận hàng';
  end if;

  select po_id, status, receipt_idempotency_key
  into v_po_id, v_po_status, v_existing_key
  from public.purchase_orders
  where po_id = p_po_id
  for update;

  if v_po_id is null then
    raise exception 'Không tìm thấy đơn mua hàng';
  end if;
  if v_po_status in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED')
    and v_existing_key = p_idempotency_key then
    return v_po_id;
  end if;
  if v_po_status <> 'SENT' then
    raise exception 'Đơn mua hàng không ở trạng thái chờ nhận';
  end if;

  for v_order_item in
    select ingredient_id, sum(quantity) as ordered_qty
    from public.purchase_order_details
    where po_id = v_po_id
    group by ingredient_id
  loop
    select coalesce(sum(nullif(item->>'qty', '')::numeric), 0)
    into v_received_qty
    from jsonb_array_elements(coalesce(p_received_items, '[]'::jsonb)) as item
    where item->>'ingredient_id' = v_order_item.ingredient_id;

    if abs(v_received_qty - v_order_item.ordered_qty) > 0.001 then
      raise exception 'Số lượng nhận phải khớp số lượng PO cho nguyên liệu %',
        v_order_item.ingredient_id;
    end if;
  end loop;

  for v_item in
    select value from jsonb_array_elements(coalesce(p_received_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_qty := nullif(v_item->>'qty', '')::numeric;
    v_batch_code := nullif(trim(v_item->>'batch_code'), '');
    v_expiry_date := nullif(v_item->>'expiry_date', '')::date;

    if v_ingredient_id is null or coalesce(v_qty, 0) <= 0 then
      raise exception 'Nguyên liệu hoặc số lượng thực nhận không hợp lệ';
    end if;
    if v_batch_code is null or v_expiry_date is null then
      raise exception 'Phải khai báo mã lô và hạn sử dụng';
    end if;
    if v_expiry_date < current_date then
      raise exception 'Không được nhập lô đã quá hạn';
    end if;
    if not exists (
      select 1 from public.purchase_order_details
      where po_id = v_po_id and ingredient_id = v_ingredient_id
    ) then
      raise exception 'Nguyên liệu không thuộc đơn mua hàng';
    end if;

    select coalesce(sum(quantity * unit_price) / nullif(sum(quantity), 0), 0)
    into v_unit_cost
    from public.purchase_order_details
    where po_id = v_po_id and ingredient_id = v_ingredient_id;

    insert into public.inventory_batches (
      batch_code, ingredient_id, qty, expiry_date, unit_cost, received_at, source_po_id
    ) values (
      v_batch_code, v_ingredient_id, v_qty, v_expiry_date, v_unit_cost, now(), v_po_id
    );

    update public.ingredients
    set stock_quantity = coalesce(stock_quantity, 0) + v_qty,
        standard_price = coalesce(v_unit_cost, standard_price),
        updated_at = now()
    where ingredient_id = v_ingredient_id;
  end loop;

  update public.purchase_orders
  set status = 'RECEIVED',
      receipt_idempotency_key = p_idempotency_key
  where po_id = v_po_id;

  return v_po_id;
end;
$$;


ALTER FUNCTION public.fn_receive_purchase_order(p_po_id uuid, p_received_items jsonb, p_idempotency_key text) OWNER TO postgres;

--
-- Name: hnm_aidet_evaluations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_aidet_evaluations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    staff_code text NOT NULL,
    scenario_id uuid NOT NULL,
    steps boolean[] NOT NULL,
    assessed_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_aidet_evaluations_steps_check CHECK (((array_ndims(steps) = 1) AND (array_length(steps, 1) = 5) AND (array_position(steps, NULL::boolean) IS NULL)))
);


ALTER TABLE public.hnm_aidet_evaluations OWNER TO postgres;

--
-- Name: fn_record_aidet_evaluation(uuid, text, uuid, boolean[]); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_aidet_evaluation(p_key uuid, p_staff_code text, p_scenario uuid, p_steps boolean[]) RETURNS public.hnm_aidet_evaluations
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_aidet_evaluations;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ ADMIN hoặc QA được ghi đánh giá AIDET'; end if;
  if p_key is null or nullif(btrim(p_staff_code),'') is null or p_scenario is null or p_steps is null
    or array_ndims(p_steps) is distinct from 1 or array_length(p_steps,1) is distinct from 5 or array_position(p_steps,null) is not null then
    raise exception 'Checklist AIDET phải có nhân sự, tình huống và đủ 5 bước'; end if;
  perform pg_advisory_xact_lock(31,hashtext(p_key::text));
  select * into item from public.hnm_aidet_evaluations where idempotency_key = p_key;
  if found then
    if item.assessed_by <> auth.uid() or item.staff_code <> btrim(p_staff_code) or item.scenario_id <> p_scenario or item.steps <> p_steps then raise exception 'Khóa chống trùng đã được dùng cho dữ liệu khác'; end if;
    return item;
  end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff_code)) then raise exception 'Không tìm thấy nhân sự trong danh mục'; end if;
  if not exists (select 1 from public.hnm_training_catalog where id = p_scenario and kind = 'SCENARIO') then raise exception 'Không tìm thấy tình huống AIDET'; end if;
  insert into public.hnm_aidet_evaluations(idempotency_key,staff_code,scenario_id,steps,assessed_by)
    values(p_key,btrim(p_staff_code),p_scenario,p_steps,auth.uid()) returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_record_aidet_evaluation(p_key uuid, p_staff_code text, p_scenario uuid, p_steps boolean[]) OWNER TO postgres;

--
-- Name: hnm_canteen_pos_reconciliations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_canteen_pos_reconciliations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    shift_date date NOT NULL,
    floor smallint NOT NULL,
    opening_cash numeric(14,0) NOT NULL,
    counted_cash numeric(14,0) NOT NULL,
    transfer_amount numeric(14,0) NOT NULL,
    pos_revenue numeric(16,2) NOT NULL,
    transaction_count bigint NOT NULL,
    unassigned_count bigint NOT NULL,
    variance_amount numeric(16,2) NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_canteen_pos_reconciliations_counted_cash_check CHECK ((counted_cash >= (0)::numeric)),
    CONSTRAINT hnm_canteen_pos_reconciliations_floor_check CHECK ((floor = ANY (ARRAY[2, 4]))),
    CONSTRAINT hnm_canteen_pos_reconciliations_opening_cash_check CHECK ((opening_cash >= (0)::numeric)),
    CONSTRAINT hnm_canteen_pos_reconciliations_transfer_amount_check CHECK ((transfer_amount >= (0)::numeric))
);


ALTER TABLE public.hnm_canteen_pos_reconciliations OWNER TO postgres;

--
-- Name: fn_record_canteen_reconciliation(uuid, date, smallint, numeric, numeric, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_canteen_reconciliation(p_key uuid, p_date date, p_floor smallint, p_opening numeric, p_cash numeric, p_transfer numeric) RETURNS public.hnm_canteen_pos_reconciliations
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
      declare item public.hnm_canteen_pos_reconciliations; summary jsonb; revenue numeric;
      begin
        if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CASHIER','FINANCE') then raise exception 'Không có quyền ghi đối soát POS'; end if;
        if p_key is null or p_date is null or not isfinite(p_date) or p_floor is null or p_floor not in (2,4)
          or p_opening is null or p_cash is null or p_transfer is null
          or p_opening::text in ('NaN','Infinity','-Infinity') or p_cash::text in ('NaN','Infinity','-Infinity') or p_transfer::text in ('NaN','Infinity','-Infinity')
          or p_opening < 0 or p_cash < 0 or p_transfer < 0 or p_opening > 1000000000000 or p_cash > 1000000000000 or p_transfer > 1000000000000
          or p_opening <> trunc(p_opening) or p_cash <> trunc(p_cash) or p_transfer <> trunc(p_transfer) then raise exception 'Ngày, tầng hoặc số tiền đối soát không hợp lệ'; end if;
        perform pg_advisory_xact_lock(28,hashtext(p_key::text));
        select * into item from public.hnm_canteen_pos_reconciliations where idempotency_key=p_key;
        if found then
          if item.created_by <> auth.uid() or item.shift_date <> p_date or item.floor <> p_floor or item.opening_cash <> p_opening or item.counted_cash <> p_cash or item.transfer_amount <> p_transfer then
            raise exception 'Khóa chống trùng đã được dùng cho phiếu khác';
          end if;
          return item;
        end if;
        if clock_timestamp() < ((p_date + time '13:00') at time zone 'Asia/Ho_Chi_Minh') then raise exception 'Chỉ ghi đối soát sau khi kết thúc ca trưa 13:00'; end if;
        summary := public.fn_canteen_pos_summary(p_date,p_floor);
        revenue := (summary->>'revenue')::numeric;
        insert into public.hnm_canteen_pos_reconciliations(idempotency_key,created_by,shift_date,floor,opening_cash,counted_cash,transfer_amount,pos_revenue,transaction_count,unassigned_count,variance_amount)
          values(p_key,auth.uid(),p_date,p_floor,p_opening,p_cash,p_transfer,revenue,(summary->>'transaction_count')::bigint,(summary->>'unassigned_count')::bigint,p_cash-p_opening+p_transfer-revenue)
          returning * into item;
        return item;
      end $$;


ALTER FUNCTION public.fn_record_canteen_reconciliation(p_key uuid, p_date date, p_floor smallint, p_opening numeric, p_cash numeric, p_transfer numeric) OWNER TO postgres;

--
-- Name: hnm_ccp_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_ccp_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    checkpoint_name text NOT NULL,
    target_min numeric NOT NULL,
    target_max numeric NOT NULL,
    recorded_value numeric NOT NULL,
    is_compliant boolean NOT NULL,
    corrective_action text,
    recorded_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    production_batch_id uuid,
    idempotency_key uuid,
    CONSTRAINT hnm_ccp_logs_compliance_value CHECK ((is_compliant = ((recorded_value >= target_min) AND (recorded_value <= target_max)))),
    CONSTRAINT hnm_ccp_logs_corrective_action CHECK ((is_compliant OR (NULLIF(TRIM(BOTH FROM corrective_action), ''::text) IS NOT NULL))),
    CONSTRAINT hnm_ccp_logs_valid_range CHECK ((target_min <= target_max))
);


ALTER TABLE public.hnm_ccp_logs OWNER TO postgres;

--
-- Name: fn_record_ccp_log(uuid, text, numeric, numeric, numeric, boolean, text, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_ccp_log(p_idempotency_key uuid, p_checkpoint_name text, p_target_min numeric, p_target_max numeric, p_recorded_value numeric, p_is_compliant boolean, p_corrective_action text, p_production_batch_id uuid) RETURNS public.hnm_ccp_logs
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  result public.hnm_ccp_logs;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền ghi nhật ký CCP';
  end if;
  if p_idempotency_key is null
     or nullif(trim(p_checkpoint_name), '') is null
     or p_target_min is null
     or p_target_max is null
     or p_recorded_value is null
     or p_is_compliant is null
     or p_target_min > p_target_max then
    raise exception 'Thông tin nhật ký CCP không hợp lệ';
  end if;
  if (case p_checkpoint_name
      when 'Tủ đông B1 (Trữ đông)' then p_target_min <> -20 or p_target_max <> -18
      when 'Tủ mát sơ chế (Thịt/Rau)' then p_target_min <> 2 or p_target_max <> 8
      when 'Tủ mát lưu mẫu thức ăn' then p_target_min <> 2 or p_target_max <> 8
      when 'Nhiệt độ tâm thức ăn (Nấu chín)' then p_target_min <> 70 or p_target_max <> 100
      when 'Khu vực bảo quản khô' then p_target_min <> 18 or p_target_max <> 28
      else true
    end) then
    raise exception 'Điểm kiểm soát hoặc ngưỡng CCP không hợp lệ';
  end if;
  if p_is_compliant is distinct from (p_recorded_value between p_target_min and p_target_max) then
    raise exception 'Trạng thái đạt/không đạt không khớp với ngưỡng CCP';
  end if;
  if not p_is_compliant and nullif(trim(p_corrective_action), '') is null then
    raise exception 'Nhiệt độ không đạt chuẩn, bắt buộc ghi hành động khắc phục';
  end if;
  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result
    from public.hnm_ccp_logs
    where idempotency_key = p_idempotency_key;
  if found then
    if result.checkpoint_name is distinct from trim(p_checkpoint_name)
       or result.target_min is distinct from p_target_min
       or result.target_max is distinct from p_target_max
       or result.recorded_value is distinct from p_recorded_value
       or result.is_compliant is distinct from p_is_compliant
       or result.corrective_action is distinct from (case when p_is_compliant then null else trim(p_corrective_action) end)
       or result.production_batch_id is distinct from p_production_batch_id then
      raise exception 'Idempotency key đã được dùng cho nội dung CCP khác';
    end if;
    return result;
  end if;

  if p_checkpoint_name = 'Nhiệt độ tâm thức ăn (Nấu chín)' then
    if p_production_batch_id is null or not exists (
      select 1 from public.production_batches
      where batch_id = p_production_batch_id
        and status in ('PENDING', 'PREPARING', 'PACKAGED')
    ) then
      raise exception 'CCP nhiệt độ món chín phải liên kết với mẻ Bếp B1 đang hoạt động';
    end if;
  end if;

  insert into public.hnm_ccp_logs (
    idempotency_key, checkpoint_name, target_min, target_max,
    recorded_value, is_compliant, corrective_action, recorded_by,
    production_batch_id
  ) values (
    p_idempotency_key, trim(p_checkpoint_name), p_target_min, p_target_max,
    p_recorded_value, p_is_compliant,
    case when p_is_compliant then null else trim(p_corrective_action) end,
    auth.uid(), p_production_batch_id
  ) returning * into result;
  return result;
end;
$$;


ALTER FUNCTION public.fn_record_ccp_log(p_idempotency_key uuid, p_checkpoint_name text, p_target_min numeric, p_target_max numeric, p_recorded_value numeric, p_is_compliant boolean, p_corrective_action text, p_production_batch_id uuid) OWNER TO postgres;

--
-- Name: fn_record_contract_addendum(uuid, uuid, text, text, date, date, numeric, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_contract_addendum(p_contract_id uuid, p_key uuid, p_code text, p_title text, p_effective_from date, p_effective_to date, p_value_delta numeric, p_description text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
declare
  actor uuid := auth.uid();
  existing public.hnm_contract_addenda;
  result_id uuid;
  parent_exists boolean;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được ghi phụ lục hợp đồng';
  end if;
  if p_contract_id is null or p_key is null or nullif(btrim(p_code), '') is null
    or nullif(btrim(p_title), '') is null or p_effective_from is null or not isfinite(p_effective_from)
    or (p_effective_to is not null and (not isfinite(p_effective_to) or p_effective_to < p_effective_from))
    or p_value_delta is null or p_value_delta::text in ('NaN','Infinity','-Infinity')
    or abs(p_value_delta) >= 1000000000000 or p_description is null
    or length(btrim(p_description)) not between 1 and 4000 then
    raise exception 'Thông tin phụ lục hợp đồng không hợp lệ';
  end if;
  if to_regclass('public.hnm_contracts') is null then
    raise exception 'Chưa có bảng hợp đồng hnm_contracts; phụ lục chưa được ghi';
  end if;
  execute 'select exists(select 1 from public.hnm_contracts where id::text = $1::text)'
    into parent_exists using p_contract_id;
  if not parent_exists then raise exception 'Không tìm thấy hợp đồng gốc'; end if;

  perform pg_advisory_xact_lock(42, hashtext(p_key::text));
  select * into existing from public.hnm_contract_addenda where idempotency_key = p_key;
  if found then
    if existing.created_by <> actor or existing.contract_id <> p_contract_id
      or existing.addendum_code <> btrim(p_code) or existing.title <> btrim(p_title)
      or existing.effective_from <> p_effective_from or existing.effective_to is distinct from p_effective_to
      or existing.value_delta <> p_value_delta or existing.description <> btrim(p_description) then
      raise exception 'Khóa chống trùng đã được dùng cho phụ lục khác';
    end if;
    return existing.id;
  end if;
  insert into public.hnm_contract_addenda(
    contract_id,idempotency_key,addendum_code,title,effective_from,effective_to,value_delta,description,created_by
  ) values (
    p_contract_id,p_key,btrim(p_code),btrim(p_title),p_effective_from,p_effective_to,p_value_delta,btrim(p_description),actor
  ) returning id into result_id;
  return result_id;
end;
$_$;


ALTER FUNCTION public.fn_record_contract_addendum(p_contract_id uuid, p_key uuid, p_code text, p_title text, p_effective_from date, p_effective_to date, p_value_delta numeric, p_description text) OWNER TO postgres;

--
-- Name: hnm_csat_surveys; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_csat_surveys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    channel text NOT NULL,
    scores integer[] NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    revision integer DEFAULT 1 NOT NULL,
    archived_at timestamp with time zone,
    CONSTRAINT hnm_csat_surveys_channel_check CHECK ((channel = ANY (ARRAY['CHANNEL_SABL'::text, 'CHANNEL_CANTEEN_T2'::text, 'CHANNEL_CANTEEN_T4'::text, 'CHANNEL_MINI_MART'::text]))),
    CONSTRAINT hnm_csat_surveys_scores_check CHECK (((array_ndims(scores) = 1) AND (array_length(scores, 1) = 6) AND (array_position(scores, NULL::integer) IS NULL) AND (scores <@ ARRAY[1, 2, 3, 4])))
);


ALTER TABLE public.hnm_csat_surveys OWNER TO postgres;

--
-- Name: fn_record_csat_survey(uuid, text, integer[]); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_csat_survey(p_key uuid, p_channel text, p_scores integer[]) RETURNS public.hnm_csat_surveys
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_csat_surveys; original jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Không có quyền ghi khảo sát CSAT'; end if;
  if p_key is null or p_channel is null or p_channel not in ('CHANNEL_SABL','CHANNEL_CANTEEN_T2','CHANNEL_CANTEEN_T4','CHANNEL_MINI_MART')
    or p_scores is null or array_ndims(p_scores) is distinct from 1 or array_length(p_scores,1) is distinct from 6
    or array_position(p_scores,null) is not null or not (p_scores <@ array[1,2,3,4]) then
    raise exception 'CSAT: cần chọn kênh và đủ 6 tiêu chí từ 1 đến 4';
  end if;
  perform pg_advisory_xact_lock(29,hashtext(p_key::text));
  select * into item from public.hnm_csat_surveys where idempotency_key=p_key for update;
  if found then
    select before_data into original from public.hnm_csat_corrections
      where survey_id=item.id order by (before_data->>'revision')::integer limit 1;
    if item.created_by <> auth.uid()
      or coalesce(original->>'channel',item.channel) <> p_channel
      or coalesce(original->'scores',to_jsonb(item.scores)) <> to_jsonb(p_scores) then
      raise exception 'Khóa chống trùng đã được dùng cho khảo sát khác';
    end if;
    return item;
  end if;
  insert into public.hnm_csat_surveys(idempotency_key,created_by,channel,scores) values(p_key,auth.uid(),p_channel,p_scores) returning * into item;
  if 1 = any(p_scores) then insert into public.hnm_csat_actions(survey_id,updated_by) values(item.id,auth.uid()); end if;
  return item;
end $$;


ALTER FUNCTION public.fn_record_csat_survey(p_key uuid, p_channel text, p_scores integer[]) OWNER TO postgres;

--
-- Name: hnm_food_cost_reports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_food_cost_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    kitchen text NOT NULL,
    report_date date NOT NULL,
    actual_cost numeric NOT NULL,
    revenue numeric NOT NULL,
    food_cost_percent numeric NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hnm_food_cost_reports_status_check CHECK ((status = ANY (ARRAY['SAFE'::text, 'WARNING'::text, 'CRITICAL_VIOLATION'::text])))
);


ALTER TABLE public.hnm_food_cost_reports OWNER TO postgres;

--
-- Name: fn_record_food_cost_report(uuid, text, date, numeric, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_food_cost_report(p_key uuid, p_kitchen text, p_date date, p_cost numeric, p_revenue numeric) RETURNS public.hnm_food_cost_reports
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare result public.hnm_food_cost_reports; ratio numeric; classification text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then raise exception 'Chỉ ADMIN được ghi báo cáo Food Cost'; end if;
  if p_key is null or nullif(btrim(p_kitchen),'') is null or p_date is null or not isfinite(p_date)
    or p_cost is null or p_revenue is null or p_cost::text in ('NaN','Infinity','-Infinity') or p_revenue::text in ('NaN','Infinity','-Infinity')
    or p_cost < 0 or p_revenue <= 0 or p_cost >= 1000000000000 or p_revenue >= 1000000000000
    or scale(p_cost) > 8 or scale(p_revenue) > 8 then raise exception 'Chi phí hoặc doanh thu không hợp lệ'; end if;
  perform pg_advisory_xact_lock(15,hashtext(p_key::text));
  select * into result from public.hnm_food_cost_reports where idempotency_key=p_key;
  if found then
    if result.created_by <> auth.uid() or result.kitchen <> btrim(p_kitchen) or result.report_date <> p_date or result.actual_cost <> p_cost or result.revenue <> p_revenue then
      raise exception 'Khóa chống trùng đã được dùng cho báo cáo khác';
    end if;
    return result;
  end if;
  ratio := p_cost / p_revenue * 100;
  classification := case when p_cost * 100 >= p_revenue * 73 then 'CRITICAL_VIOLATION' when p_cost * 100 >= p_revenue * 68 then 'WARNING' else 'SAFE' end;
  insert into public.hnm_food_cost_reports(idempotency_key,created_by,kitchen,report_date,actual_cost,revenue,food_cost_percent,status)
  values(p_key,auth.uid(),btrim(p_kitchen),p_date,p_cost,p_revenue,ratio,classification) returning * into result;
  if classification = 'CRITICAL_VIOLATION' then
    insert into public.hnm_food_cost_actions(report_id,action_type,status) values(result.id,'RCA_CAPA_CEO','PENDING');
  end if;
  return result;
end $$;


ALTER FUNCTION public.fn_record_food_cost_report(p_key uuid, p_kitchen text, p_date date, p_cost numeric, p_revenue numeric) OWNER TO postgres;

--
-- Name: fn_record_food_safety_incident(uuid, text, text, text, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_food_safety_incident(p_key uuid, p_type text, p_location text, p_description text, p_detected timestamp with time zone) RETURNS public.hnm_food_safety_incidents
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_food_safety_incidents; reported timestamptz; month_start date; previous_count bigint;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','CHEF','QA','WAREHOUSE') then raise exception 'Không có quyền ghi sự cố ATTP'; end if;
  if p_key is null or p_type is null or p_type not in ('SPOILED_FOOD','DAMAGED_PACKAGING','OTHER') or nullif(btrim(p_location),'') is null
    or nullif(btrim(p_description),'') is null or p_detected is null or not isfinite(p_detected) then raise exception 'Thông tin sự cố ATTP không hợp lệ'; end if;
  perform pg_advisory_xact_lock(24, hashtext(p_key::text));
  select * into item from public.hnm_food_safety_incidents where idempotency_key=p_key;
  if found then
    if item.reported_by <> auth.uid() or item.incident_type <> p_type or item.location <> btrim(p_location) or item.description <> btrim(p_description) or item.detected_at <> p_detected then raise exception 'Khóa chống trùng đã được dùng cho sự cố khác'; end if;
    return item;
  end if;
  reported := clock_timestamp();
  if p_detected > reported then raise exception 'Thời điểm phát hiện không được ở tương lai'; end if;
  month_start := date_trunc('month', p_detected at time zone 'Asia/Ho_Chi_Minh')::date;
  perform pg_advisory_xact_lock(25,hashtext(p_type || month_start::text));
  select count(*) into previous_count from public.hnm_food_safety_incidents
    where incident_type=p_type and (detected_at at time zone 'Asia/Ho_Chi_Minh')::date >= month_start
      and (detected_at at time zone 'Asia/Ho_Chi_Minh')::date < (month_start + interval '1 month')::date;
  insert into public.hnm_food_safety_incidents(idempotency_key,incident_type,location,description,detected_at,reported_at,reported_by,status,initial_late,rca_required)
  values(p_key,p_type,btrim(p_location),btrim(p_description),p_detected,reported,auth.uid(),'EMERGENCY_ACTIVE',reported-p_detected > interval '15 minutes',previous_count >= 1)
  returning * into item;
  insert into public.hnm_food_safety_alerts(incident_id,recipient_role,created_at) values(item.id,'CHEF',reported),(item.id,'QA',reported);
  return item;
end $$;


ALTER FUNCTION public.fn_record_food_safety_incident(p_key uuid, p_type text, p_location text, p_description text, p_detected timestamp with time zone) OWNER TO postgres;

--
-- Name: hnm_food_safety_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_food_safety_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    log_type text NOT NULL,
    data jsonb NOT NULL,
    note text,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hnm_food_safety_logs_log_type_check CHECK ((log_type = ANY (ARRAY['THAW'::text, 'PREP'::text])))
);


ALTER TABLE public.hnm_food_safety_logs OWNER TO postgres;

--
-- Name: fn_record_food_safety_log(uuid, text, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_food_safety_log(p_key uuid, p_type text, p_data jsonb) RETURNS public.hnm_food_safety_logs
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  result public.hnm_food_safety_logs;
  minutes numeric;
  temp numeric;
  note_text text;
  label text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền ghi nhật ký an toàn thực phẩm';
  end if;
  if p_key is null or p_type is null or p_type not in ('THAW', 'PREP')
    or jsonb_typeof(p_data) is distinct from 'object' or nullif(btrim(p_data->>'ingredient'), '') is null then
    raise exception 'Thông tin nhật ký SOP không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(10, hashtext(p_key::text));
  select * into result from public.hnm_food_safety_logs where idempotency_key = p_key;
  if found then
    if result.created_by <> auth.uid() or result.log_type <> p_type or result.data <> p_data then
      raise exception 'Khóa chống trùng đã được dùng cho nội dung khác';
    end if;
    return result;
  end if;
  if p_type = 'THAW' then
    minutes := extract(epoch from ((p_data->>'end')::timestamptz - (p_data->>'start')::timestamptz)) / 60;
    if minutes is null or minutes::text in ('NaN', 'Infinity', '-Infinity') or minutes <= 0 then raise exception 'SOP C.2.04: Giờ kết thúc phải sau giờ bắt đầu'; end if;
    if p_data->'bansConfirmed' is distinct from 'true'::jsonb
      or p_data->'roomTemp' is distinct from 'false'::jsonb or p_data->'unsealedWater' is distinct from 'false'::jsonb
      or p_data->'mixedCooked' is distinct from 'false'::jsonb or p_data->'refrozen' is distinct from 'false'::jsonb
      or p_data->'indefiniteWait' is distinct from 'false'::jsonb then
      raise exception 'SOP C.2.04: Vi phạm hoặc chưa xác nhận 5 lệnh cấm';
    end if;
    temp := nullif(p_data->>'temperature', '')::numeric;
    if temp::text in ('NaN', 'Infinity', '-Infinity') then raise exception 'SOP C.2.04: Nhiệt độ không hợp lệ'; end if;
    case p_data->>'method'
      when 'REFRIGERATOR_0_5C' then
        label := 'Tủ mát';
        if temp is null or temp not between 0 and 5 or minutes not between 720 and 1440
          or p_data->'bottomShelf' is distinct from 'true'::jsonb or p_data->'sealedContainer' is distinct from 'true'::jsonb then
          raise exception 'SOP C.2.04: Tủ mát 0–5°C, 12–24 giờ, ngăn dưới và thùng kín';
        end if;
      when 'RUNNING_WATER_UNDER_21C' then
        label := 'Nước chảy';
        if temp is null or temp >= 21 or minutes > 120 or p_data->'sealedBag' is distinct from 'true'::jsonb
          or p_data->'cookImmediately' is distinct from 'true'::jsonb then
          raise exception 'SOP C.2.04: Nước chảy dưới 21°C, tối đa 120 phút, bọc kín và nấu ngay';
        end if;
      when 'MICROWAVE_IMMEDIATE_COOK' then
        label := 'Vi sóng';
        if p_data->'cookImmediately' is distinct from 'true'::jsonb or p_data->'bulkBatch' is distinct from 'false'::jsonb then
          raise exception 'SOP C.2.04: Vi sóng phải nấu ngay và không dùng cho lô lớn';
        end if;
      else raise exception 'SOP C.2.04: Phương pháp không hợp lệ';
    end case;
    note_text := format('Rã đông %s: %s - %s', label,
      to_char((p_data->>'start')::timestamptz at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'),
      to_char((p_data->>'end')::timestamptz at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI'));
  else
    if p_data->'handwashed' is distinct from 'true'::jsonb or p_data->'glovesChanged' is distinct from 'true'::jsonb then
      raise exception 'SOP C.2.05: Bắt buộc rửa tay và thay găng';
    end if;
    if p_data->>'zone' not in ('ZONE_SO_CHE', 'ZONE_NAU', 'ZONE_CHIA_SUAT') or p_data->>'zone' is null then
      raise exception 'SOP C.2.05: Khu vực không hợp lệ';
    end if;
    case p_data->>'color'
      when 'XANH_LA' then
        if p_data->'wash1' is distinct from 'true'::jsonb or p_data->'wash2' is distinct from 'true'::jsonb or p_data->'wash3' is distinct from 'true'::jsonb then raise exception 'SOP C.2.05: Rau củ phải rửa đủ 3 bước'; end if;
      when 'VANG' then
        if p_data->'runningWater' is distinct from 'true'::jsonb or p_data->'stagnantWater' is distinct from 'false'::jsonb then raise exception 'SOP C.2.05: Thịt phải rửa nước chảy, không ngâm'; end if;
      when 'XANH_BIEN' then
        if p_data->'seafoodZone' is distinct from 'true'::jsonb or p_data->'drained' is distinct from 'true'::jsonb then raise exception 'SOP C.2.05: Hải sản phải ở khu riêng và để ráo'; end if;
      when 'DO' then
        if p_data->>'zone' <> 'ZONE_CHIA_SUAT' then raise exception 'SOP C.2.05: Hoa quả cắt chỉ tại khu chia suất'; end if;
        if p_data->>'fruitStorage' = 'CHILLED' then
          temp := nullif(p_data->>'fruitTemp', '')::numeric;
          if temp is null or temp::text in ('NaN', 'Infinity', '-Infinity') or temp not between 0 and 5 then raise exception 'SOP C.2.05: Bảo quản hoa quả ở 0–5°C'; end if;
        elsif p_data->>'fruitStorage' is distinct from 'ROOM' then raise exception 'SOP C.2.05: Chọn điều kiện bảo quản hoa quả';
        end if;
      when 'TRANG', 'GHI' then
        if p_data->>'zone' not in ('ZONE_NAU', 'ZONE_CHIA_SUAT') then raise exception 'SOP C.2.05: Dụng cụ trắng/ghi không dùng tại khu sơ chế'; end if;
      else raise exception 'SOP C.2.05: Mã màu không hợp lệ';
    end case;
    minutes := nullif(p_data->>'waitMinutes', '')::numeric;
    if minutes is null or minutes::text in ('NaN', 'Infinity', '-Infinity') or minutes < 0 then raise exception 'SOP C.2.05: Thời gian chờ không hợp lệ'; end if;
    if p_data->>'color' = 'DO' and p_data->>'fruitStorage' = 'ROOM' and minutes > 30 then
      raise exception 'SOP C.2.05: Hoa quả cắt ở nhiệt độ phòng không quá 30 phút';
    end if;
    if minutes > 30 then note_text := 'Cảnh báo SOP C.2.05: tồn đọng quá 30 phút'; end if;
  end if;
  insert into public.hnm_food_safety_logs(idempotency_key, log_type, data, note, created_by)
  values (p_key, p_type, p_data, note_text, auth.uid()) returning * into result;
  return result;
end $$;


ALTER FUNCTION public.fn_record_food_safety_log(p_key uuid, p_type text, p_data jsonb) OWNER TO postgres;

--
-- Name: fn_record_management_report(uuid, text, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_management_report(p_key uuid, p_kind text, p_payload jsonb) RETURNS public.hnm_management_reports
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
declare item public.hnm_management_reports; starts date; ends date; vals jsonb; i integer; v numeric; limits numeric[] := array[15,15,20,15,15,10,10];
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') <> 'ADMIN' then raise exception 'Chỉ ADMIN được ghi báo cáo quản trị'; end if;
  if p_key is null or p_kind is null or p_kind not in ('WEEKLY','AI') or jsonb_typeof(p_payload) is distinct from 'object'
    or jsonb_typeof(p_payload->'start') is distinct from 'string' or jsonb_typeof(p_payload->'end') is distinct from 'string'
    or p_payload->>'start' !~ '^\d{4}-\d{2}-\d{2}$' or p_payload->>'end' !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Kỳ báo cáo không hợp lệ'; end if;
  begin starts := (p_payload->>'start')::date; ends := (p_payload->>'end')::date;
  exception when invalid_datetime_format or datetime_field_overflow then raise exception 'Ngày báo cáo không hợp lệ'; end;
  if (p_kind = 'WEEKLY' and ends - starts <> 6) or (p_kind = 'AI' and ends - starts <> 29) then raise exception 'Báo cáo tuần cần 7 ngày; đánh giá AI cần 30 ngày'; end if;
  if p_kind = 'WEEKLY' then
    if jsonb_typeof(p_payload->'otCurrent') is distinct from 'number' or jsonb_typeof(p_payload->'otPrevious') is distinct from 'number'
      or jsonb_typeof(p_payload->'leftoverKg') is distinct from 'number' or jsonb_typeof(p_payload->'planned') is distinct from 'number'
      or jsonb_typeof(p_payload->'actual') is distinct from 'number' or jsonb_typeof(p_payload->'rootCause') is distinct from 'string'
      or nullif(btrim(p_payload->>'rootCause'),'') is null or jsonb_typeof(p_payload->'proposal') is distinct from 'string'
      or length(p_payload->>'rootCause') > 4000 or length(p_payload->>'proposal') > 4000 then raise exception 'Báo cáo tuần thiếu số liệu hoặc nguyên nhân OT'; end if;
    if (p_payload->>'otCurrent')::numeric not between 0 and 1000000000 or (p_payload->>'otPrevious')::numeric not between 0 and 1000000000 or (p_payload->>'leftoverKg')::numeric not between 0 and 1000000000
      or (p_payload->>'planned')::numeric not between 0 and 1000000000 or (p_payload->>'actual')::numeric not between 0 and 1000000000
      or trunc((p_payload->>'planned')::numeric) <> (p_payload->>'planned')::numeric or trunc((p_payload->>'actual')::numeric) <> (p_payload->>'actual')::numeric then raise exception 'Giờ, cân nặng và số suất không hợp lệ'; end if;
  else
    vals := p_payload->'scores';
    if jsonb_typeof(p_payload->'subject') is distinct from 'string' or nullif(btrim(p_payload->>'subject'),'') is null
      or length(p_payload->>'subject') > 200 or jsonb_typeof(vals) is distinct from 'array' then raise exception 'Đánh giá AI cần đối tượng và đủ 7 điểm'; end if;
    if jsonb_array_length(vals) <> 7 then raise exception 'Đánh giá AI cần đối tượng và đủ 7 điểm'; end if;
    for i in 0..6 loop
      if jsonb_typeof(vals->i) is distinct from 'number' then raise exception 'Điểm AI không hợp lệ'; end if;
      v := (vals->>i)::numeric;
      if v < 0 or v > limits[i+1] then raise exception 'Điểm AI vượt trọng số'; end if;
    end loop;
  end if;
  perform pg_advisory_xact_lock(33,hashtext(p_key::text));
  select * into item from public.hnm_management_reports where idempotency_key=p_key;
  if found then
    if item.created_by <> auth.uid() or item.kind <> p_kind or item.payload <> p_payload then raise exception 'Khóa chống trùng đã được dùng cho báo cáo khác'; end if;
    return item;
  end if;
  insert into public.hnm_management_reports(idempotency_key,kind,payload,created_by) values(p_key,p_kind,p_payload,auth.uid()) returning * into item;
  return item;
end $_$;


ALTER FUNCTION public.fn_record_management_report(p_key uuid, p_kind text, p_payload jsonb) OWNER TO postgres;

--
-- Name: fn_record_sabl_delivery(uuid, text, jsonb, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_sabl_delivery(p_order_id uuid, p_action text, p_payload jsonb, p_idempotency_key uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_actor uuid := auth.uid();
  v_order public.hnm_therapeutic_orders%rowtype;
  v_record public.sabl_delivery_records%rowtype;
  v_previous public.sabl_delivery_actions%rowtype;
  v_status text;
  v_dispatch_temp numeric;
  v_handoff_temp numeric;
  v_waiting_minutes integer;
  v_now timestamptz := clock_timestamp();
  v_reason text;
  v_result jsonb;
  v_vehicle_code text;
  v_route text;
  v_signature text;
  v_patient_name text;
  v_room_bed text;
  v_diet_code text;
  v_is_patient_present boolean;
  v_cooking_end_at timestamptz;
  v_late boolean;
begin
  if v_actor is null or coalesce(public.get_user_role(v_actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền cập nhật giao nhận SABL';
  end if;
  if p_order_id is null or p_idempotency_key is null or p_action is null
    or p_action not in ('DISPATCH', 'IN_TRANSIT', 'HANDOFF', 'BEDSIDE', 'COLLECT')
    or jsonb_typeof(p_payload) is distinct from 'object' then
    raise exception 'Thông tin giao nhận SABL hoặc khóa chống trùng không hợp lệ';
  end if;

  perform pg_advisory_xact_lock(7, hashtext(p_idempotency_key::text));
  select * into v_previous from public.sabl_delivery_actions
   where idempotency_key = p_idempotency_key;
  if found then
    if v_previous.order_id is distinct from p_order_id
      or v_previous.action is distinct from p_action
      or v_previous.created_by is distinct from v_actor then
      raise exception 'Khóa chống trùng đã được dùng cho thao tác giao nhận khác';
    end if;
    return v_previous.result;
  end if;

  select * into v_order from public.hnm_therapeutic_orders
   where id = p_order_id for update;
  if not found or v_order.production_batch_id is null then
    raise exception 'Không tìm thấy y lệnh gắn với mẻ Bếp B1';
  end if;

  select * into v_record from public.sabl_delivery_records
   where order_id = p_order_id for update;

  if p_action = 'DISPATCH' then
    if found or upper(coalesce(v_order.status, '')) <> 'PACKAGED' then
      raise exception 'Chỉ y lệnh đã đóng gói và chưa xuất bếp mới được phép dispatch';
    end if;
    if exists (
      select 1 from public.sabl_delivery_incidents
       where batch_id = v_order.production_batch_id
    ) then
      raise exception 'Mẻ đã bị thu hồi theo NCR C.5.01-BM; không được dispatch';
    end if;
    v_dispatch_temp := nullif(p_payload->>'dispatchTemp', '')::numeric;
    v_vehicle_code := nullif(btrim(p_payload->>'vehicleCode'), '');
    v_diet_code := nullif(btrim(p_payload->>'dietCode'), '');
    v_cooking_end_at := nullif(p_payload->>'cookingEndTime', '')::timestamptz;
    if v_dispatch_temp is null or v_dispatch_temp < 60 then
      raise exception 'BLOCK_DISPATCH: SOP C.2.BV11 yêu cầu nhiệt độ xuất bếp tối thiểu 60°C';
    end if;
    if v_vehicle_code not in ('XE_03', 'XE_04', 'XE_05', 'XE_06')
      or p_payload->>'vehicleType' is distinct from 'CLEAN_SABL' then
      raise exception 'SOP C.2.BV11: Chỉ xe luồng sạch XE_03 đến XE_06 được giao suất SABL';
    end if;
    if v_diet_code is distinct from btrim(v_order.diet_code) then
      raise exception 'Mã chế độ ăn không khớp y lệnh SABL';
    end if;
    if v_cooking_end_at is null or v_cooking_end_at > v_now then
      raise exception 'Thời điểm kết thúc nấu phải hợp lệ và không ở tương lai';
    end if;
    insert into public.sabl_delivery_records (
      order_id, batch_id, status, vehicle_code, vehicle_type, dispatch_temp, cooking_end_at
    ) values (
      p_order_id, v_order.production_batch_id, 'DISPATCHED', v_vehicle_code, 'CLEAN_SABL',
      v_dispatch_temp, v_cooking_end_at
    ) returning * into v_record;

  elsif not found then
    raise exception 'Y lệnh chưa có hồ sơ xuất bếp';
  elsif p_action = 'IN_TRANSIT' then
    if v_record.status <> 'DISPATCHED' then
      raise exception 'Chỉ được bắt đầu vận chuyển sau khi xác nhận xuất bếp';
    end if;
    v_route := nullif(btrim(p_payload->>'route'), '');
    if v_route is null then raise exception 'Phải ghi tuyến vận chuyển đến tầng/khoa'; end if;
    update public.sabl_delivery_records set status = 'IN_TRANSIT', route = v_route, updated_at = v_now
     where order_id = p_order_id returning * into v_record;

  elsif p_action = 'HANDOFF' then
    if v_record.status <> 'IN_TRANSIT' then
      raise exception 'Y lệnh phải đang vận chuyển trước khi bàn giao tại khoa';
    end if;
    v_handoff_temp := nullif(p_payload->>'handoffTemp', '')::numeric;
    v_signature := nullif(btrim(p_payload->>'nurseSignature'), '');
    if v_signature is null then raise exception 'C_5.BV08-BM: Bắt buộc có xác nhận Điều dưỡng trực ca'; end if;
    if v_handoff_temp is null or v_handoff_temp <= 50
      or v_now - v_record.cooking_end_at > interval '120 minutes' then
      v_reason := case
        when v_handoff_temp is null or v_handoff_temp <= 50 then 'Nhiệt độ bàn giao không đạt yêu cầu trên 50°C'
        else 'Quá SLA 120 phút kể từ thời điểm kết thúc nấu'
      end;
      insert into public.sabl_delivery_incidents (
        batch_id, order_id, form_code, reason, notify_role, created_by
      ) values (
        v_record.batch_id, p_order_id, 'C.5.01-BM', v_reason, 'BEP_TRUONG', v_actor
      );
      update public.sabl_delivery_records set status = 'RECALLED', updated_at = v_now
       where batch_id = v_record.batch_id;
      v_result := jsonb_build_object(
        'ok', false, 'status', 'RECALLED',
        'message', v_reason || '. Lô đã bị thu hồi; đã ghi NCR C.5.01-BM và cảnh báo BEP_TRUONG.'
      );
    else
      update public.sabl_delivery_records
         set status = 'HANDED_OFF', handoff_temp = v_handoff_temp,
             handoff_at = v_now, nurse_signature = v_signature, updated_at = v_now
       where order_id = p_order_id returning * into v_record;
      perform public.fn_deliver_therapeutic_orders(
        v_record.batch_id, array[p_order_id], p_idempotency_key
      );
    end if;

  elsif p_action = 'BEDSIDE' then
    if v_record.status not in ('HANDED_OFF', 'WAITING_PATIENT') then
      raise exception 'Y lệnh chưa được bàn giao Điều dưỡng tại khoa';
    end if;
    v_is_patient_present := coalesce((p_payload->>'isPatientPresent')::boolean, false);
    v_waiting_minutes := (p_payload->>'waitingMinutes')::integer;
    if v_waiting_minutes is null or v_waiting_minutes < 0 then
      raise exception 'Thời gian chờ phải là số phút không âm';
    end if;
    v_patient_name := nullif(btrim(p_payload->>'patientName'), '');
    v_room_bed := nullif(btrim(p_payload->>'roomBedNumber'), '');
    v_diet_code := nullif(btrim(p_payload->>'dietCode'), '');
    if v_is_patient_present and (
      v_patient_name is distinct from btrim(v_order.patient_name)
      or v_room_bed is distinct from btrim(v_order.room_bed)
      or v_diet_code is distinct from btrim(v_order.diet_code)
    ) then
      raise exception 'SOP C.2.BV11: Đối chiếu tại giường không khớp đầy đủ tên, buồng/giường và mã chế độ';
    end if;
    if not v_is_patient_present and v_waiting_minutes > 15
      and nullif(btrim(p_payload->>'nurseNote'), '') is null then
      raise exception 'C_5.BV08-BM: Quá 15 phút phải ghi nhận bàn giao và ghi chú Điều dưỡng';
    end if;
    v_status := case
      when v_is_patient_present then 'DELIVERED'
      when v_waiting_minutes > 15 then 'HANDOVER_TO_NURSE'
      else 'WAITING_PATIENT'
    end;
    update public.sabl_delivery_records
       set status = v_status, bedside_at = v_now, waiting_minutes = v_waiting_minutes,
           nurse_note = nullif(btrim(p_payload->>'nurseNote'), ''), updated_at = v_now
     where order_id = p_order_id returning * into v_record;
    v_result := jsonb_build_object('ok', true, 'status', v_status);

  elsif p_action = 'COLLECT' then
    if v_record.status not in ('DELIVERED', 'HANDOVER_TO_NURSE') then
      raise exception 'Chỉ được thu khay sau khi phát suất hoặc bàn giao Điều dưỡng';
    end if;
    v_vehicle_code := nullif(btrim(p_payload->>'vehicleCode'), '');
    if p_payload->>'vehicleType' is distinct from 'DIRTY_TRAY'
      or v_vehicle_code is null
      or v_vehicle_code in ('XE_03', 'XE_04', 'XE_05', 'XE_06') then
      raise exception 'C_5.BV09-BM: Cấm dùng xe luồng sạch để thu khay bẩn';
    end if;
    v_late := v_now - v_record.handoff_at > interval '120 minutes';
    update public.sabl_delivery_records
       set status = 'COLLECTED', collection_vehicle_code = v_vehicle_code,
           collection_vehicle_type = 'DIRTY_TRAY', tray_collection_at = v_now,
           tray_collection_late = v_late, updated_at = v_now
     where order_id = p_order_id returning * into v_record;
    v_result := jsonb_build_object(
      'ok', true, 'status', 'COLLECTED',
      'warning', case when v_late
        then 'Vi phạm SLA thu hồi >120 phút; đã ghi nhận cảnh báo C_5.BV09-BM.'
        else null end
    );
  end if;

  if v_result is null then
    v_result := jsonb_build_object('ok', true, 'status', v_record.status);
  end if;
  insert into public.sabl_delivery_actions (idempotency_key, order_id, action, result, created_by)
  values (p_idempotency_key, p_order_id, p_action, v_result, v_actor);
  return v_result;
end;
$$;


ALTER FUNCTION public.fn_record_sabl_delivery(p_order_id uuid, p_action text, p_payload jsonb, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_record_sop_assessment(uuid, text, integer, integer, boolean[], boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_sop_assessment(p_key uuid, p_staff_code text, p_total integer, p_correct integer, p_checklist boolean[], p_knockout boolean) RETURNS public.hnm_sop_assessments
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_sop_assessments; result_value text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA') then
    raise exception 'Chỉ ADMIN hoặc QA được ghi sát hạch SOP';
  end if;
  if p_key is null or nullif(btrim(p_staff_code),'') is null or p_total is null or p_total not between 15 and 20
    or p_correct is null or p_correct not between 0 and p_total or p_knockout is null
    or p_checklist is null or array_ndims(p_checklist) <> 1 or array_length(p_checklist,1) <> 6
    or array_position(p_checklist,null) is not null then
    raise exception 'Sát hạch SOP: dữ liệu lý thuyết hoặc 6 tiêu chí thực hành không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(22, hashtext(p_key::text));
  select * into item from public.hnm_sop_assessments where idempotency_key = p_key;
  if found then
    if item.assessed_by <> auth.uid() or item.staff_code <> btrim(p_staff_code) or item.total_questions <> p_total
      or item.correct_answers <> p_correct or item.practical_checklist <> p_checklist or item.knockout <> p_knockout then
      raise exception 'Khóa chống trùng đã được dùng cho sát hạch khác';
    end if;
    return item;
  end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff_code)) then
    raise exception 'Không tìm thấy mã nhân sự trong danh mục staff';
  end if;
  result_value := case when not p_knockout and p_correct * 5 >= p_total * 4 and array_position(p_checklist,false) is null then 'PASSED' else 'FAILED' end;
  insert into public.hnm_sop_assessments(idempotency_key, staff_code, assessed_by, total_questions, correct_answers, practical_checklist, knockout, result)
  values(p_key, btrim(p_staff_code), auth.uid(), p_total, p_correct, p_checklist, p_knockout, result_value) returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_record_sop_assessment(p_key uuid, p_staff_code text, p_total integer, p_correct integer, p_checklist boolean[], p_knockout boolean) OWNER TO postgres;

--
-- Name: hnm_storage_checks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_storage_checks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    location text NOT NULL,
    check_date date NOT NULL,
    shift text NOT NULL,
    kind text NOT NULL,
    temperature numeric NOT NULL,
    details jsonb NOT NULL,
    issues text[] NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hnm_storage_checks_kind_check CHECK ((kind = ANY (ARRAY['DRY_STORAGE'::text, 'CHILLER'::text, 'FREEZER'::text]))),
    CONSTRAINT hnm_storage_checks_shift_check CHECK ((shift = ANY (ARRAY['SHIFT_MORNING'::text, 'SHIFT_AFTERNOON'::text])))
);


ALTER TABLE public.hnm_storage_checks OWNER TO postgres;

--
-- Name: fn_record_storage_check(uuid, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_storage_check(p_key uuid, p_data jsonb) RETURNS public.hnm_storage_checks
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare result public.hnm_storage_checks; temp numeric; floor_cm numeric; wall_cm numeric; issues text[] := array[]::text[]; date_value date;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','WAREHOUSE','QA') then raise exception 'Không có quyền ghi nhật ký kho'; end if;
  if p_key is null or jsonb_typeof(p_data) is distinct from 'object' or nullif(btrim(p_data->>'location'),'') is null
    or coalesce(p_data->>'shift','') not in ('SHIFT_MORNING','SHIFT_AFTERNOON') or nullif(p_data->>'date','') is null then raise exception 'Thông tin ca và kho không hợp lệ'; end if;
  date_value := (p_data->>'date')::date;
  temp := nullif(p_data->>'temperature','')::numeric;
  if not isfinite(date_value) or temp is null or temp::text in ('NaN','Infinity','-Infinity') then raise exception 'Ngày hoặc nhiệt độ không hợp lệ'; end if;
  perform pg_advisory_xact_lock(19,hashtext(p_key::text));
  select * into result from public.hnm_storage_checks where idempotency_key=p_key;
  if found then
    if result.created_by <> auth.uid() or result.details is distinct from p_data then raise exception 'Khóa chống trùng đã được dùng cho nhật ký khác'; end if;
    return result;
  end if;
  case p_data->>'kind'
    when 'DRY_STORAGE' then
      floor_cm := nullif(p_data->>'floor','')::numeric;
      wall_cm := nullif(p_data->>'wall','')::numeric;
      if floor_cm is null or wall_cm is null or floor_cm::text in ('NaN','Infinity','-Infinity') or wall_cm::text in ('NaN','Infinity','-Infinity') or floor_cm < 0 or wall_cm < 0 then raise exception 'Kho khô: khoảng cách không hợp lệ'; end if;
      if floor_cm < 15 or wall_cm < 20 or temp >= 25 then issues := array_append(issues,'Kho khô: cách sàn ≥15cm, tường ≥20cm, nhiệt độ <25°C.'); end if;
    when 'CHILLER' then
      if coalesce(p_data->>'range','') not in ('STANDARD_0_5','SAMPLE_2_8') then raise exception 'C.5.04-BM: Dải nhiệt độ không hợp lệ'; end if;
      if p_data->>'shelf' is distinct from 'COOKED_VEGETABLE_RAW' then raise exception 'C.5.04-BM: Ngăn trên chín, giữa rau, dưới thực phẩm sống'; end if;
      if (p_data->>'range' = 'STANDARD_0_5' and temp not between 0 and 5) or (p_data->>'range' = 'SAMPLE_2_8' and temp not between 2 and 8) then issues := array_append(issues,'C.5.04-BM: Nhiệt độ ngoài dải cấu hình.'); end if;
    when 'FREEZER' then
      if nullif(btrim(p_data->>'itemName'),'') is null or nullif(p_data->>'frozenDate','') is null or nullif(p_data->>'expiryDate','') is null
        or (p_data->>'expiryDate')::date < (p_data->>'frozenDate')::date then raise exception 'C.5.02-BM: Nhãn tên, ngày cấp đông và hạn sử dụng không hợp lệ'; end if;
      if not isfinite((p_data->>'frozenDate')::date) or not isfinite((p_data->>'expiryDate')::date) then raise exception 'C.5.02-BM: Ngày trên nhãn không hợp lệ'; end if;
      if temp > -18 then issues := array_append(issues,'C.5.02-BM: Tủ đông phải ≤ -18°C.'); end if;
    else raise exception 'Loại kho/tủ không hợp lệ';
  end case;
  insert into public.hnm_storage_checks(idempotency_key,created_by,location,check_date,shift,kind,temperature,details,issues)
  values(p_key,auth.uid(),btrim(p_data->>'location'),date_value,p_data->>'shift',p_data->>'kind',temp,p_data,issues) returning * into result;
  return result;
end $$;


ALTER FUNCTION public.fn_record_storage_check(p_key uuid, p_data jsonb) OWNER TO postgres;

--
-- Name: hnm_storage_incidents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_storage_incidents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    location text NOT NULL,
    description text NOT NULL,
    detected_at timestamp with time zone NOT NULL,
    reported_at timestamp with time zone NOT NULL,
    report_code text DEFAULT 'C.5.01-BM'::text NOT NULL,
    late boolean NOT NULL,
    CONSTRAINT hnm_storage_incidents_check CHECK ((reported_at >= detected_at))
);


ALTER TABLE public.hnm_storage_incidents OWNER TO postgres;

--
-- Name: fn_record_storage_incident(uuid, text, text, timestamp with time zone); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_storage_incident(p_key uuid, p_location text, p_description text, p_detected_at timestamp with time zone) RETURNS public.hnm_storage_incidents
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_storage_incidents; reported timestamptz;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','WAREHOUSE','CHEF','QA') then
    raise exception 'Không có quyền ghi sự cố kho';
  end if;
  if p_key is null or nullif(btrim(p_location),'') is null or nullif(btrim(p_description),'') is null
    or p_detected_at is null or not isfinite(p_detected_at) then
    raise exception 'C.5.01-BM: Cần địa điểm, nội dung và thời điểm phát hiện';
  end if;
  perform pg_advisory_xact_lock(21, hashtext(p_key::text));
  select * into item from public.hnm_storage_incidents where idempotency_key = p_key;
  if found then
    if item.created_by <> auth.uid() or item.location <> btrim(p_location)
      or item.description <> btrim(p_description) or item.detected_at <> p_detected_at then
      raise exception 'Khóa chống trùng đã được dùng cho sự cố khác';
    end if;
    return item;
  end if;
  reported := clock_timestamp();
  if p_detected_at > reported then raise exception 'Thời điểm phát hiện không được ở tương lai'; end if;
  insert into public.hnm_storage_incidents(idempotency_key, created_by, location, description, detected_at, reported_at, late)
  values(p_key, auth.uid(), btrim(p_location), btrim(p_description), p_detected_at, reported, reported - p_detected_at > interval '30 minutes')
  returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_record_storage_incident(p_key uuid, p_location text, p_description text, p_detected_at timestamp with time zone) OWNER TO postgres;

--
-- Name: fn_record_supplier_assessment(uuid, text, date, date, numeric, numeric, numeric); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_supplier_assessment(p_key uuid, p_supplier text, p_start date, p_end date, p_quality numeric, p_delivery numeric, p_cooperation numeric) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare existing public.hnm_supplier_assessments; result uuid;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then raise exception 'Chỉ ADMIN được chấm điểm NCC'; end if;
  if p_key is null or nullif(btrim(p_supplier),'') is null or p_start is null or p_end is null or not isfinite(p_start) or not isfinite(p_end) or p_end < p_start
    or p_quality is null or p_delivery is null or p_cooperation is null or p_quality::text in ('NaN','Infinity','-Infinity')
    or p_delivery::text in ('NaN','Infinity','-Infinity') or p_cooperation::text in ('NaN','Infinity','-Infinity')
    or p_quality not between 0 and 40 or p_delivery not between 0 and 30 or p_cooperation not between 0 and 20 then raise exception 'Điểm hoặc kỳ đánh giá NCC không hợp lệ'; end if;
  perform pg_advisory_xact_lock(16,hashtext(p_supplier));
  perform pg_advisory_xact_lock(18,hashtext(p_key::text));
  select * into existing from public.hnm_supplier_assessments where idempotency_key=p_key;
  if found then
    if existing.created_by <> auth.uid() or existing.supplier_id <> p_supplier or existing.period_start <> p_start or existing.period_end <> p_end
      or existing.quality <> p_quality or existing.delivery <> p_delivery or existing.cooperation <> p_cooperation then raise exception 'Khóa chống trùng đã được dùng cho đánh giá khác'; end if;
    return existing.id;
  end if;
  if not exists (select 1 from public.suppliers where supplier_id::text=p_supplier) then raise exception 'Không tìm thấy NCC'; end if;
  insert into public.hnm_supplier_assessments(idempotency_key,created_by,supplier_id,period_start,period_end,quality,delivery,cooperation)
  values(p_key,auth.uid(),p_supplier,p_start,p_end,p_quality,p_delivery,p_cooperation) returning id into result;
  return result;
end $$;


ALTER FUNCTION public.fn_record_supplier_assessment(p_key uuid, p_supplier text, p_start date, p_end date, p_quality numeric, p_delivery numeric, p_cooperation numeric) OWNER TO postgres;

--
-- Name: fn_record_supplier_ncr(uuid, text, text, date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_supplier_ncr(p_key uuid, p_supplier text, p_code text, p_date date) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare existing public.hnm_supplier_ncr; result uuid;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA') then raise exception 'Không có quyền ghi NCR NCC'; end if;
  if p_key is null or nullif(btrim(p_supplier),'') is null or nullif(btrim(p_code),'') is null or p_date is null or not isfinite(p_date) then raise exception 'Thông tin NCR NCC không hợp lệ'; end if;
  perform pg_advisory_xact_lock(16,hashtext(p_supplier));
  perform pg_advisory_xact_lock(17,hashtext(p_key::text));
  select * into existing from public.hnm_supplier_ncr where idempotency_key=p_key;
  if found then
    if existing.created_by <> auth.uid() or existing.supplier_id <> p_supplier or existing.report_code <> btrim(p_code) or existing.incident_date <> p_date then raise exception 'Khóa chống trùng đã được dùng cho NCR khác'; end if;
    return existing.id;
  end if;
  if not exists (select 1 from public.suppliers where supplier_id::text=p_supplier) then raise exception 'Không tìm thấy NCC'; end if;
  insert into public.hnm_supplier_ncr(idempotency_key,created_by,supplier_id,report_code,incident_date)
  values(p_key,auth.uid(),p_supplier,btrim(p_code),p_date) returning id into result;
  return result;
end $$;


ALTER FUNCTION public.fn_record_supplier_ncr(p_key uuid, p_supplier text, p_code text, p_date date) OWNER TO postgres;

--
-- Name: fn_record_supplier_ncr_in_warehouse(uuid, text, text, date, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_supplier_ncr_in_warehouse(p_key uuid, p_supplier text, p_code text, p_date date, p_location text, p_description text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare ncr_id uuid; current_record public.hnm_supplier_ncr;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA') then raise exception 'Không có quyền ghi NCR NCC'; end if;
  if nullif(btrim(p_location),'') is null or nullif(btrim(p_description),'') is null then raise exception 'C.5.01-BM: Cần địa điểm kho và nội dung NCR'; end if;
  ncr_id := public.fn_record_supplier_ncr(p_key,p_supplier,p_code,p_date);
  select * into current_record from public.hnm_supplier_ncr where id=ncr_id for update;
  if current_record.location is not null then
    if current_record.location is distinct from btrim(p_location) or current_record.description is distinct from btrim(p_description) then
      raise exception 'Khóa chống trùng đã được dùng cho nội dung NCR khác';
    end if;
    return ncr_id;
  end if;
  update public.hnm_supplier_ncr set location=btrim(p_location),description=btrim(p_description) where id=ncr_id;
  return ncr_id;
end $$;


ALTER FUNCTION public.fn_record_supplier_ncr_in_warehouse(p_key uuid, p_supplier text, p_code text, p_date date, p_location text, p_description text) OWNER TO postgres;

--
-- Name: fn_record_three_step_inspection(uuid, integer, text, uuid, text, numeric, numeric, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_three_step_inspection(p_idempotency_key uuid, p_step_type integer, p_dish_name text, p_production_batch_id uuid, p_sample_box_code text, p_sample_weight_ml numeric, p_storage_temp numeric, p_inspector_signature text) RETURNS public.hnm_three_step_inspections
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  result public.hnm_three_step_inspections;
begin
  if auth.uid() is null
     or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền ghi kiểm thực 3 bước';
  end if;
  if p_idempotency_key is null
     or p_step_type is null
     or p_step_type not between 1 and 3
     or nullif(trim(p_dish_name), '') is null
     or p_production_batch_id is null
     or nullif(trim(p_inspector_signature), '') is null
     or p_sample_weight_ml is null
     or p_storage_temp is null then
    raise exception 'Thông tin kiểm thực 3 bước không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(2, hashtext(p_idempotency_key::text));
  select * into result
    from public.hnm_three_step_inspections
    where idempotency_key = p_idempotency_key;
  if found then
    if result.step_type is distinct from p_step_type
       or result.dish_name is distinct from trim(p_dish_name)
       or result.production_batch_id is distinct from p_production_batch_id
       or result.sample_box_code is distinct from nullif(trim(p_sample_box_code), '')
       or result.sample_weight_ml is distinct from p_sample_weight_ml
       or result.storage_temp is distinct from p_storage_temp
       or result.inspector_signature is distinct from trim(p_inspector_signature) then
      raise exception 'Idempotency key đã được dùng cho nội dung kiểm thực khác';
    end if;
    return result;
  end if;

  if not exists (
    select 1 from public.production_batches
    where batch_id = p_production_batch_id
      and dish_name = trim(p_dish_name)
      and status in ('PENDING', 'PREPARING', 'PACKAGED')
  ) then
    raise exception 'Mẻ Bếp B1 không tồn tại, món ăn không khớp hoặc mẻ đã kết thúc';
  end if;

  insert into public.hnm_three_step_inspections (
    idempotency_key, step_type, dish_name, production_batch_id,
    sample_box_code, sample_weight_ml, storage_temp, expiry_time,
    inspector_signature, status
  ) values (
    p_idempotency_key, p_step_type, trim(p_dish_name), p_production_batch_id,
    nullif(trim(p_sample_box_code), ''), p_sample_weight_ml, p_storage_temp,
    now() + interval '24 hours', trim(p_inspector_signature), 'Storing'
  ) returning * into result;
  return result;
end;
$$;


ALTER FUNCTION public.fn_record_three_step_inspection(p_idempotency_key uuid, p_step_type integer, p_dish_name text, p_production_batch_id uuid, p_sample_box_code text, p_sample_weight_ml numeric, p_storage_temp numeric, p_inspector_signature text) OWNER TO postgres;

--
-- Name: fn_record_three_step_inspection_v2(uuid, integer, text, uuid, text, numeric, numeric, text, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_three_step_inspection_v2(p_key uuid, p_step integer, p_dish text, p_batch uuid, p_box text, p_amount numeric, p_storage numeric, p_signature text, p_details jsonb) RETURNS public.hnm_three_step_inspections
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  result public.hnm_three_step_inspections;
  temp numeric;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền ghi kiểm thực 3 bước';
  end if;
  if p_step is null or p_step not between 1 and 3 then raise exception 'C.5.05-BM: Bước kiểm thực không hợp lệ'; end if;
  if p_details is null or jsonb_typeof(p_details) <> 'object' then raise exception 'C.5.05-BM: Thiếu nội dung kiểm thực'; end if;
  if nullif(p_details->>'thawLogId', '') is not null and
    (p_step <> 2 or not exists (select 1 from public.hnm_food_safety_logs
      where id = (p_details->>'thawLogId')::uuid and log_type = 'THAW')) then
    raise exception 'C.5.05-BM: Nhật ký rã đông không hợp lệ cho Mẫu số 2';
  end if;
  if p_step = 1 and (p_details->'sensory' is distinct from 'true'::jsonb or p_details->'coldTemperature' is distinct from 'true'::jsonb
    or p_details->'documents' is distinct from 'true'::jsonb or p_details->'expiry' is distinct from 'true'::jsonb) then
    raise exception 'C.5.05-BM: Phải kiểm tra đủ các tiêu chí tiếp nhận';
  elsif p_step = 2 then
    temp := nullif(p_details->>'coreTemp', '')::numeric;
    if temp is null or temp::text in ('NaN', 'Infinity', '-Infinity') or (p_details->>'foodType' = 'MEAT_FISH' and temp < 75)
      or (p_details->>'foodType' = 'SOUP' and temp <> 100)
      or coalesce(p_details->>'foodType', '') not in ('MEAT_FISH', 'SOUP') then
      raise exception 'C.5.05-BM: Tâm thịt/cá ≥75°C; canh/súp 100°C';
    end if;
  elsif p_step = 3 then
    temp := nullif(p_details->>'holdingTemp', '')::numeric;
    if temp is null or temp::text in ('NaN', 'Infinity', '-Infinity') or temp < 60 then raise exception 'C.5.05-BM: Giữ nóng phải ≥60°C'; end if;
  end if;
  if p_amount is null or p_storage is null or p_amount::text in ('NaN', 'Infinity', '-Infinity')
    or p_storage::text in ('NaN', 'Infinity', '-Infinity') or p_storage not between 2 and 8 or p_details->'sealed' is distinct from 'true'::jsonb
    or (p_details->>'sampleType' = 'SOLID' and p_amount < 100)
    or (p_details->>'sampleType' = 'LIQUID' and p_amount < 150)
    or coalesce(p_details->>'sampleType', '') not in ('SOLID', 'LIQUID') then
    raise exception 'C.5.05-BM: Mẫu đặc ≥100g, lỏng ≥150ml, niêm phong ở 2–8°C';
  end if;
  
  if to_regprocedure('public.fn_record_three_step_inspection(uuid,integer,text,uuid,text,numeric,numeric,text)') is not null then
    select * into result from public.fn_record_three_step_inspection(p_key, p_step, p_dish, p_batch, p_box, p_amount, p_storage, p_signature);
    if result.inspection_details is not null and result.inspection_details is distinct from p_details then
      raise exception 'Khóa chống trùng đã được dùng cho nội dung kiểm thực khác';
    end if;
    update public.hnm_three_step_inspections set inspection_details = p_details, sample_type = p_details->>'sampleType',
      thaw_log_id = nullif(p_details->>'thawLogId', '')::uuid
      where id = result.id returning * into result;
  else
    insert into public.hnm_three_step_inspections (inspection_step, dish_name, production_batch_id, sample_box, sample_amount, storage_temp, inspector_signature, idempotency_key, inspection_details, sample_type, thaw_log_id)
    values (p_step, p_dish, p_batch, p_box, p_amount, p_storage, p_signature, p_key, p_details, p_details->>'sampleType', nullif(p_details->>'thawLogId', '')::uuid)
    on conflict (idempotency_key) do update set inspection_details = excluded.inspection_details
    returning * into result;
  end if;
  return result;
end $$;


ALTER FUNCTION public.fn_record_three_step_inspection_v2(p_key uuid, p_step integer, p_dish text, p_batch uuid, p_box text, p_amount numeric, p_storage numeric, p_signature text, p_details jsonb) OWNER TO postgres;

--
-- Name: hnm_visual_a1_scores; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_visual_a1_scores (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    staff_code text NOT NULL,
    correct_answers integer NOT NULL,
    result text NOT NULL,
    assessed_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_visual_a1_scores_check CHECK ((result =
CASE
    WHEN (correct_answers >= 8) THEN 'PASSED'::text
    WHEN (correct_answers >= 5) THEN 'REMINDER_NEEDED'::text
    ELSE 'FAILED_RETRAIN'::text
END)),
    CONSTRAINT hnm_visual_a1_scores_correct_answers_check CHECK (((correct_answers >= 0) AND (correct_answers <= 10))),
    CONSTRAINT hnm_visual_a1_scores_result_check CHECK ((result = ANY (ARRAY['PASSED'::text, 'REMINDER_NEEDED'::text, 'FAILED_RETRAIN'::text])))
);


ALTER TABLE public.hnm_visual_a1_scores OWNER TO postgres;

--
-- Name: fn_record_visual_a1_score(uuid, text, integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_record_visual_a1_score(p_key uuid, p_staff_code text, p_correct integer) RETURNS public.hnm_visual_a1_scores
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_visual_a1_scores; result_value text;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ ADMIN hoặc QA được ghi điểm Visual A1'; end if;
  if p_key is null or nullif(btrim(p_staff_code),'') is null or p_correct is null or p_correct not between 0 and 10 then raise exception 'Số câu đúng phải là số nguyên từ 0 đến 10 và có nhân sự'; end if;
  perform pg_advisory_xact_lock(32,hashtext(p_key::text));
  select * into item from public.hnm_visual_a1_scores where idempotency_key = p_key;
  if found then
    if item.assessed_by <> auth.uid() or item.staff_code <> btrim(p_staff_code) or item.correct_answers <> p_correct then raise exception 'Khóa chống trùng đã được dùng cho dữ liệu khác'; end if;
    return item;
  end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff_code)) then raise exception 'Không tìm thấy nhân sự trong danh mục'; end if;
  result_value := case when p_correct >= 8 then 'PASSED' when p_correct >= 5 then 'REMINDER_NEEDED' else 'FAILED_RETRAIN' end;
  insert into public.hnm_visual_a1_scores(idempotency_key,staff_code,correct_answers,result,assessed_by)
    values(p_key,btrim(p_staff_code),p_correct,result_value,auth.uid()) returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_record_visual_a1_score(p_key uuid, p_staff_code text, p_correct integer) OWNER TO postgres;

--
-- Name: fn_recover_pos_device(uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_recover_pos_device(p_id uuid, p_secret text) RETURNS public.hnm_pos_devices
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
declare
  actor uuid := auth.uid();
  device public.hnm_pos_devices;
  previous public.hnm_pos_device_credentials;
  next_hash text;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') <> 'ADMIN' then
    raise exception 'Chỉ ADMIN được khôi phục liên kết POS';
  end if;
  if p_id is null or p_secret is null or p_secret !~ '^[0-9a-f]{64}$' then
    raise exception 'Thông tin khôi phục thiết bị POS không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(32, hashtext(p_id::text));
  select * into device from public.hnm_pos_devices where id = p_id;
  if not found then raise exception 'Không tìm thấy thiết bị POS cần khôi phục'; end if;
  next_hash := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  select * into previous from public.hnm_pos_device_credentials where device_id = p_id for update;
  if not found then
    insert into public.hnm_pos_device_credentials(device_id, credential_hash, enrolled_by)
      values (p_id, next_hash, actor);
  elsif previous.credential_hash <> next_hash then
    update public.hnm_pos_device_credentials
      set credential_hash = next_hash, enrolled_by = actor where device_id = p_id;
  end if;
  return device;
end;
$_$;


ALTER FUNCTION public.fn_recover_pos_device(p_id uuid, p_secret text) OWNER TO postgres;

--
-- Name: fn_register_pos_device(uuid, text, smallint); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_register_pos_device(p_id uuid, p_name text, p_floor smallint) RETURNS public.hnm_pos_devices
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  existing public.hnm_pos_devices;
  normalized_name text := btrim(p_name);
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') <> 'ADMIN' then
    raise exception 'Chỉ quản trị viên được đăng ký thiết bị POS';
  end if;
  if p_id is null or normalized_name is null or length(normalized_name) not between 1 and 100
    or p_floor is null or p_floor not in (2, 4) then
    raise exception 'Mã, tên hoặc tầng thiết bị POS không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(31, hashtext(p_id::text));
  select * into existing from public.hnm_pos_devices where id = p_id;
  if found then
    if existing.registered_by <> auth.uid() or existing.device_name <> normalized_name
      or existing.floor <> p_floor then
      raise exception 'Mã thiết bị đã được dùng cho thông tin khác';
    end if;
    return existing;
  end if;
  begin
    insert into public.hnm_pos_devices(id, device_name, floor, registered_by)
      values (p_id, normalized_name, p_floor, auth.uid()) returning * into existing;
  exception when unique_violation then
    raise exception 'Tên thiết bị POS đã được đăng ký';
  end;
  return existing;
end;
$$;


ALTER FUNCTION public.fn_register_pos_device(p_id uuid, p_name text, p_floor smallint) OWNER TO postgres;

--
-- Name: fn_revise_waste_quantity(uuid, uuid, integer, numeric, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_revise_waste_quantity(p_key uuid, p_id uuid, p_revision integer, p_quantity numeric, p_reason text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.waste_records; previous public.hnm_waste_revisions;
  before_value jsonb; after_value jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','CHEF','QA') then
    raise exception 'Không có quyền sửa hao hụt';
  end if;
  if p_key is null or p_id is null or p_revision is null or p_revision < 1
    or p_quantity is null or p_quantity::text in ('NaN','Infinity','-Infinity')
    or p_quantity <= 0 or p_quantity >= 100000000000 or trunc(p_quantity,3) <> p_quantity
    or p_reason is null or length(btrim(p_reason)) not between 1 and 2000 then
    raise exception 'Số lượng hoặc lý do điều chỉnh hao hụt không hợp lệ';
  end if;
  perform pg_advisory_xact_lock(41, hashtext(p_key::text));
  select * into previous from public.hnm_waste_revisions where idempotency_key = p_key;
  if found then
    if previous.created_by is distinct from auth.uid() or previous.waste_id is distinct from p_id
      or previous.expected_revision is distinct from p_revision or previous.requested_quantity is distinct from p_quantity
      or previous.reason is distinct from btrim(p_reason) then
      raise exception 'Khóa chống trùng đã được dùng cho yêu cầu khác';
    end if;
    return previous.after_data;
  end if;
  select * into item from public.waste_records where id = p_id for update;
  if not found or item.archived_at is not null or item.revision <> p_revision then
    raise exception 'Hao hụt đã thay đổi hoặc đã lưu trữ; tải lại trước khi sửa';
  end if;
  if item.quantity is null or item.quantity <= 0 or item.quantity::text in ('NaN','Infinity','-Infinity')
    or (item.estimated_loss_value is not null and (item.estimated_loss_value < 0
      or item.estimated_loss_value::text in ('NaN','Infinity','-Infinity'))) then
    raise exception 'Số liệu hao hụt gốc không hợp lệ; cần đối soát';
  end if;
  before_value := to_jsonb(item);
  update public.waste_records set
    estimated_loss_value = case when item.estimated_loss_value is null then null
      else round(item.estimated_loss_value * p_quantity / item.quantity, 2) end,
    quantity = p_quantity, revision = revision + 1
    where id = p_id returning * into item;
  after_value := to_jsonb(item);
  insert into public.hnm_waste_revisions(idempotency_key,waste_id,created_by,expected_revision,requested_quantity,reason,before_data,after_data)
    values(p_key,p_id,auth.uid(),p_revision,p_quantity,btrim(p_reason),before_value,after_value);
  return after_value;
end $$;


ALTER FUNCTION public.fn_revise_waste_quantity(p_key uuid, p_id uuid, p_revision integer, p_quantity numeric, p_reason text) OWNER TO postgres;

--
-- Name: fn_save_stocktake_counts(uuid, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_save_stocktake_counts(p_session_id uuid, p_counts jsonb) RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
declare
  actor uuid := auth.uid();
  item jsonb;
  v_batch_id uuid;
  v_actual_qty numeric;
  seen_batch_ids uuid[] := '{}';
  saved_count integer := 0;
  session_row public.hnm_stocktake_sessions;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'WAREHOUSE') then
    raise exception 'Chỉ ADMIN hoặc PHỤ TRÁCH KHO được nhập số đếm';
  end if;
  if p_session_id is null or p_counts is null or jsonb_typeof(p_counts) <> 'array'
    or jsonb_array_length(p_counts) = 0 or jsonb_array_length(p_counts) > 5000 then
    raise exception 'Danh sách số đếm không hợp lệ';
  end if;
  select * into session_row from public.hnm_stocktake_sessions where id = p_session_id for update;
  if not found or session_row.status <> 'DRAFT' then raise exception 'Không tìm thấy phiếu nháp để ghi số đếm'; end if;

  for item in select value from jsonb_array_elements(p_counts) loop
    if jsonb_typeof(item) <> 'object' or item->>'batch_id' is null
      or coalesce(item->>'actual_qty', '') !~ '^[0-9]+([.][0-9]{1,3})?$' then
      raise exception 'Số đếm phải là số không âm, tối đa 3 chữ số thập phân';
    end if;
    begin
      v_batch_id := (item->>'batch_id')::uuid;
      v_actual_qty := (item->>'actual_qty')::numeric;
    exception when others then
      raise exception 'Mã lô hoặc số đếm không hợp lệ';
    end;
    if v_actual_qty >= 100000000000 then raise exception 'Số đếm vượt giới hạn cho phép'; end if;
    if v_batch_id = any(seen_batch_ids) then raise exception 'Danh sách có mã lô trùng lặp'; end if;
    seen_batch_ids := array_append(seen_batch_ids, v_batch_id);
    update public.hnm_stocktake_lines
      set actual_qty = v_actual_qty, counted_by = actor, counted_at = clock_timestamp()
      where session_id = p_session_id and hnm_stocktake_lines.batch_id = v_batch_id;
    if not found then raise exception 'Có lô không thuộc phiếu kiểm kê này'; end if;
    saved_count := saved_count + 1;
  end loop;
  if saved_count <> jsonb_array_length(p_counts) then raise exception 'Danh sách có mã lô trùng lặp'; end if;
  return saved_count;
end;
$_$;


ALTER FUNCTION public.fn_save_stocktake_counts(p_session_id uuid, p_counts jsonb) OWNER TO postgres;

--
-- Name: fn_save_visual_quiz_question(uuid, uuid, integer, text, text[], integer, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_save_visual_quiz_question(p_key uuid, p_id uuid, p_revision integer, p_prompt text, p_options text[], p_correct integer, p_archive boolean) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_visual_quiz_questions; previous public.hnm_visual_quiz_changes; request jsonb; answer jsonb;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được quản lý câu hỏi Visual A1';
  end if;
  if p_key is null or p_id is null or p_revision is null or p_revision < 0
    or p_prompt is null or length(btrim(p_prompt)) not between 1 and 2000
    or p_options is null or array_ndims(p_options) is distinct from 1
    or array_lower(p_options, 1) <> 1 or array_length(p_options, 1) is distinct from 4
    or exists (select 1 from unnest(p_options) opt where opt is null or length(btrim(opt)) not between 1 and 500)
    or p_correct is null or p_correct not between 0 and 3 or p_archive is null then
    raise exception 'Câu hỏi cần nội dung, bốn đáp án và đáp án đúng hợp lệ';
  end if;
  request := jsonb_build_object('id',p_id,'revision',p_revision,'prompt',p_prompt,
    'options',p_options,'correct',p_correct,'archive',p_archive);
  perform pg_advisory_xact_lock(37, hashtext(p_key::text));
  select * into previous from public.hnm_visual_quiz_changes where idempotency_key = p_key;
  if found then
    if previous.created_by <> auth.uid() or previous.request <> request then
      raise exception 'Khóa chống trùng đã được dùng cho câu hỏi khác';
    end if;
    return previous.result;
  end if;
  select * into item from public.hnm_visual_quiz_questions where id = p_id for update;
  if found then
    if item.archived_at is not null or item.revision <> p_revision then
      raise exception 'Câu hỏi đã thay đổi hoặc đã lưu trữ; tải lại';
    end if;
    update public.hnm_visual_quiz_questions set prompt = btrim(p_prompt), options = p_options,
      correct_index = p_correct, revision = revision + 1,
      archived_at = case when p_archive then clock_timestamp() else null end
      where id = p_id returning * into item;
  else
    if p_revision <> 0 or p_archive then raise exception 'Không tìm thấy câu hỏi'; end if;
    insert into public.hnm_visual_quiz_questions(id,prompt,options,correct_index,created_by)
      values(p_id,btrim(p_prompt),p_options,p_correct,auth.uid()) returning * into item;
  end if;
  answer := to_jsonb(item);
  insert into public.hnm_visual_quiz_changes values(p_key,auth.uid(),request,answer);
  return answer;
end $$;


ALTER FUNCTION public.fn_save_visual_quiz_question(p_key uuid, p_id uuid, p_revision integer, p_prompt text, p_options text[], p_correct integer, p_archive boolean) OWNER TO postgres;

--
-- Name: fn_start_production(uuid, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_start_production(p_batch_id uuid, p_items jsonb) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_item jsonb;
  v_ingredient_id text;
  v_quantity numeric;
  v_available numeric;
  v_remaining numeric;
  v_batch record;
begin
  if auth.uid() is null then
    raise exception 'Yêu cầu đăng nhập';
  end if;
  if not exists (
    select 1 from public.production_batches
    where batch_id = p_batch_id and status = 'PENDING'
  ) then
    raise exception 'Lệnh nấu không ở trạng thái chờ sơ chế';
  end if;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_quantity := nullif(v_item->>'quantity', '')::numeric;
    if v_ingredient_id is null or coalesce(v_quantity, 0) <= 0 then
      raise exception 'Định mức nguyên liệu không hợp lệ';
    end if;
    select coalesce(sum(qty), 0)
      into v_available
    from public.inventory_batches
    where ingredient_id = v_ingredient_id
      and qty > 0
      and (expiry_date is null or expiry_date >= current_date);
    if v_available < v_quantity then
      raise exception 'Nguyên liệu % không đủ tồn khả dụng FEFO', v_ingredient_id;
    end if;
  end loop;

  for v_item in select value from jsonb_array_elements(coalesce(p_items, '[]'::jsonb))
  loop
    v_ingredient_id := v_item->>'ingredient_id';
    v_remaining := nullif(v_item->>'quantity', '')::numeric;
    for v_batch in
      select id, qty
      from public.inventory_batches
      where ingredient_id = v_ingredient_id
        and qty > 0
        and (expiry_date is null or expiry_date >= current_date)
      order by expiry_date asc nulls last, received_at asc, id asc
      for update
    loop
      exit when v_remaining <= 0;
      if v_batch.qty >= v_remaining then
        update public.inventory_batches set qty = qty - v_remaining where id = v_batch.id;
        v_remaining := 0;
      else
        v_remaining := v_remaining - v_batch.qty;
        update public.inventory_batches set qty = 0 where id = v_batch.id;
      end if;
    end loop;
    update public.ingredients
    set stock_quantity = greatest(coalesce(stock_quantity, 0) - (
      (v_item->>'quantity')::numeric
    ), 0),
    updated_at = now()
    where ingredient_id = v_ingredient_id;
  end loop;

  update public.production_batches
  set status = 'PREPARING',
      updated_at = now()
  where batch_id = p_batch_id;

  return p_batch_id;
end;
$$;


ALTER FUNCTION public.fn_start_production(p_batch_id uuid, p_items jsonb) OWNER TO postgres;

--
-- Name: hnm_food_cost_rca_submissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_food_cost_rca_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    report_id uuid NOT NULL,
    submitted_by uuid NOT NULL,
    recipient_group text NOT NULL,
    root_cause text NOT NULL,
    corrective_action text NOT NULL,
    preventive_action text NOT NULL,
    submitted_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hnm_food_cost_rca_submissions_recipient_group_check CHECK ((recipient_group = 'ADMIN_BOD'::text))
);


ALTER TABLE public.hnm_food_cost_rca_submissions OWNER TO postgres;

--
-- Name: fn_submit_food_cost_rca(uuid, uuid, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_submit_food_cost_rca(p_key uuid, p_report uuid, p_root text, p_corrective text, p_preventive text) RETURNS public.hnm_food_cost_rca_submissions
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_food_cost_rca_submissions; action public.hnm_food_cost_actions;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') <> 'ADMIN' then raise exception 'Chỉ ADMIN được trình RCA/CAPA'; end if;
  if p_key is null or p_report is null or nullif(btrim(p_root),'') is null or nullif(btrim(p_corrective),'') is null or nullif(btrim(p_preventive),'') is null then
    raise exception 'Cần nhập nguyên nhân gốc, hành động khắc phục và phòng ngừa';
  end if;
  perform pg_advisory_xact_lock(20,hashtext(p_key::text));
  select * into item from public.hnm_food_cost_rca_submissions where idempotency_key=p_key;
  if found then
    if item.submitted_by <> auth.uid() or item.report_id <> p_report or item.root_cause <> btrim(p_root) or item.corrective_action <> btrim(p_corrective) or item.preventive_action <> btrim(p_preventive) then
      raise exception 'Khóa chống trùng đã được dùng cho báo cáo khác';
    end if;
    return item;
  end if;
  select * into action from public.hnm_food_cost_actions where report_id=p_report for update;
  if not found or action.status <> 'PENDING' then raise exception 'Yêu cầu RCA/CAPA không tồn tại hoặc đã trình'; end if;
  insert into public.hnm_food_cost_rca_submissions(idempotency_key,report_id,submitted_by,recipient_group,root_cause,corrective_action,preventive_action)
  values(p_key,p_report,auth.uid(),'ADMIN_BOD',btrim(p_root),btrim(p_corrective),btrim(p_preventive)) returning * into item;
  update public.hnm_food_cost_actions set status='SUBMITTED' where report_id=p_report;
  return item;
end $$;


ALTER FUNCTION public.fn_submit_food_cost_rca(p_key uuid, p_report uuid, p_root text, p_corrective text, p_preventive text) OWNER TO postgres;

--
-- Name: fn_submit_food_safety_rca(uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_submit_food_safety_rca(p_incident uuid, p_text text) RETURNS public.hnm_food_safety_incidents
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare item public.hnm_food_safety_incidents;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()),'') not in ('ADMIN','QA') then raise exception 'Chỉ QA hoặc ADMIN được trình RCA ATTP'; end if;
  if nullif(btrim(p_text),'') is null then raise exception 'Nhập nội dung RCA'; end if;
  select * into item from public.hnm_food_safety_incidents where id=p_incident for update;
  if not found or not item.rca_required then raise exception 'Sự cố không có yêu cầu RCA'; end if;
  if item.rca_submitted_at is not null then
    if item.rca_text <> btrim(p_text) or item.rca_submitted_by <> auth.uid() then raise exception 'RCA đã được trình'; end if;
    return item;
  end if;
  update public.hnm_food_safety_incidents set rca_text=btrim(p_text),rca_submitted_at=clock_timestamp(),rca_submitted_by=auth.uid()
    where id=p_incident returning * into item;
  return item;
end $$;


ALTER FUNCTION public.fn_submit_food_safety_rca(p_incident uuid, p_text text) OWNER TO postgres;

--
-- Name: fn_submit_stocktake(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_submit_stocktake(p_session_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE v_status text;
BEGIN
    IF auth.uid() IS NULL OR coalesce(public.get_user_role(auth.uid()), '') NOT IN ('ADMIN', 'WAREHOUSE') THEN
        RAISE EXCEPTION 'Chỉ ADMIN hoặc WAREHOUSE mới được gửi duyệt phiếu kiểm kê';
    END IF;
    
    SELECT status INTO v_status FROM public.hnm_stocktake_sessions WHERE id = p_session_id FOR UPDATE;
    IF v_status != 'DRAFT' THEN 
        RAISE EXCEPTION 'Chỉ phiếu nháp mới được gửi duyệt'; 
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM public.hnm_stocktake_lines WHERE session_id = p_session_id AND actual_qty IS NOT NULL) THEN
        RAISE EXCEPTION 'Phải nhập ít nhất một số đếm thực tế trước khi gửi duyệt';
    END IF;

    UPDATE public.hnm_stocktake_sessions 
    SET status = 'SUBMITTED', submitted_by = auth.uid(), submitted_at = now() 
    WHERE id = p_session_id;
END; $$;


ALTER FUNCTION public.fn_submit_stocktake(p_session_id uuid) OWNER TO postgres;

--
-- Name: hnm_visual_quiz_attempts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_visual_quiz_attempts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    staff_code text NOT NULL,
    assessed_by uuid NOT NULL,
    answers jsonb NOT NULL,
    snapshot jsonb NOT NULL,
    correct_answers integer NOT NULL,
    result text NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_visual_quiz_attempts_correct_answers_check CHECK (((correct_answers >= 0) AND (correct_answers <= 10))),
    CONSTRAINT hnm_visual_quiz_attempts_result_check CHECK ((result = ANY (ARRAY['PASSED'::text, 'REMINDER_NEEDED'::text, 'FAILED_RETRAIN'::text])))
);


ALTER TABLE public.hnm_visual_quiz_attempts OWNER TO postgres;

--
-- Name: fn_submit_visual_quiz(uuid, text, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_submit_visual_quiz(p_key uuid, p_staff text, p_answers jsonb) RETURNS public.hnm_visual_quiz_attempts
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $_$
declare
  previous public.hnm_visual_quiz_attempts; item public.hnm_visual_quiz_questions;
  entry jsonb; snapshots jsonb := '[]'::jsonb; score integer := 0;
  question_id uuid; selected integer; expected_revision integer;
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN', 'QA') then
    raise exception 'Chỉ ADMIN hoặc QA được ghi bài Visual A1';
  end if;
  if p_key is null or nullif(btrim(p_staff),'') is null or jsonb_typeof(p_answers) is distinct from 'array' then
    raise exception 'Bài Visual A1 cần nhân sự và 10 câu trả lời';
  end if;
  if jsonb_array_length(p_answers) <> 10 then raise exception 'Bài Visual A1 cần đúng 10 câu trả lời'; end if;
  perform pg_advisory_xact_lock(38, hashtext(p_key::text));
  select * into previous from public.hnm_visual_quiz_attempts where idempotency_key = p_key;
  if found then
    if previous.assessed_by <> auth.uid() or previous.staff_code <> btrim(p_staff) or previous.answers <> p_answers then
      raise exception 'Khóa chống trùng đã được dùng cho bài khác';
    end if;
    return previous;
  end if;
  if not exists (select 1 from public.staff where staff_code = btrim(p_staff)) then
    raise exception 'Không tìm thấy nhân sự trong danh mục';
  end if;
  if (select count(distinct lower(value->>'id')) from jsonb_array_elements(p_answers)) <> 10 then
    raise exception 'Bài Visual A1 phải có 10 câu khác nhau';
  end if;
  for entry in select value from jsonb_array_elements(p_answers) order by value->>'id' loop
    if jsonb_typeof(entry) is distinct from 'object' or jsonb_typeof(entry->'id') is distinct from 'string'
      or jsonb_typeof(entry->'revision') is distinct from 'number'
      or jsonb_typeof(entry->'answer') is distinct from 'number'
      or (entry->>'revision') !~ '^[1-9][0-9]{0,8}$' or (entry->>'answer') !~ '^[0-3]$' then
      raise exception 'Câu trả lời Visual A1 không hợp lệ';
    end if;
    begin question_id := (entry->>'id')::uuid;
    exception when invalid_text_representation then raise exception 'Mã câu hỏi Visual A1 không hợp lệ'; end;
    selected := (entry->>'answer')::integer;
    expected_revision := (entry->>'revision')::integer;
    select * into item from public.hnm_visual_quiz_questions where id = question_id for share;
    if not found or item.archived_at is not null or item.revision <> expected_revision then
      raise exception 'Câu hỏi đã thay đổi hoặc đã lưu trữ; tải lại bài';
    end if;
    if selected = item.correct_index then score := score + 1; end if;
    snapshots := snapshots || jsonb_build_array(jsonb_build_object('id',item.id,'revision',item.revision,
      'prompt',item.prompt,'options',item.options,'correct',item.correct_index,'answer',selected));
  end loop;
  insert into public.hnm_visual_quiz_attempts(idempotency_key,staff_code,assessed_by,answers,snapshot,correct_answers,result)
    values(p_key,btrim(p_staff),auth.uid(),p_answers,snapshots,score,
      case when score >= 8 then 'PASSED' when score >= 5 then 'REMINDER_NEEDED' else 'FAILED_RETRAIN' end)
    returning * into previous;
  return previous;
end $_$;


ALTER FUNCTION public.fn_submit_visual_quiz(p_key uuid, p_staff text, p_answers jsonb) OWNER TO postgres;

--
-- Name: fn_supplier_current_score(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_supplier_current_score(p_supplier text) RETURNS TABLE(total_score numeric, grade text, ncr_count bigint)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if auth.uid() is null or coalesce(public.get_user_role(auth.uid()), '') not in ('ADMIN','QA') then raise exception 'Không có quyền xem đánh giá NCC'; end if;
  return query select score.total, case when score.total >= 85 then 'HANG_A' when score.total >= 70 then 'HANG_B' when score.total >= 50 then 'HANG_C' else 'HANG_D' end, score.n
  from (
    select a.quality + a.delivery + a.cooperation + greatest(0::numeric, 10 - 5 * count(n.id)) as total, count(n.id) as n
    from public.hnm_supplier_assessments a
    left join public.hnm_supplier_ncr n on n.supplier_id = a.supplier_id and n.incident_date between a.period_start and a.period_end
    where a.id = (select id from public.hnm_supplier_assessments where supplier_id = p_supplier order by created_at desc, id desc limit 1)
    group by a.id
  ) score;
end
$$;


ALTER FUNCTION public.fn_supplier_current_score(p_supplier text) OWNER TO postgres;

--
-- Name: fn_supplier_po_guard(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_supplier_po_guard() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare current_grade text; supplier text;
begin
  supplier := new.supplier_id::text;
  if supplier is null then return new; end if;
  if tg_op = 'INSERT' or new.status in ('SENT','ISSUED') then
    perform pg_advisory_xact_lock(16,hashtext(supplier));
    select grade into current_grade from public.fn_supplier_current_score(supplier);
    if current_grade = 'HANG_D' then raise exception 'NCC hạng D bị khóa tạo hoặc phát hành PO'; end if;
  end if;
  return new;
end $$;


ALTER FUNCTION public.fn_supplier_po_guard() OWNER TO postgres;

--
-- Name: fn_update_therapeutic_order_status(uuid, uuid[], text, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_update_therapeutic_order_status(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) RETURNS uuid[]
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  actor uuid := auth.uid();
  batch public.production_batches%rowtype;
  bom public.dish_bom_versions%rowtype;
  ingredient record;
  orders uuid[];
  result uuid[];
  items jsonb := '[]'::jsonb;
  amount numeric;
  export_id uuid;
begin
  if actor is null or coalesce(public.get_user_role(actor), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền cập nhật trạng thái y lệnh';
  end if;
  if p_batch_id is null or p_idempotency_key is null
    or coalesce(cardinality(p_order_ids), 0) = 0
    or p_target_status is null or p_target_status not in ('PREPARING', 'PACKAGED') then
    raise exception 'Mẻ, y lệnh, trạng thái và khóa chống trùng không hợp lệ';
  end if;
  select array_agg(id order by id) into orders from (select distinct unnest(p_order_ids) as id) selected;
  if cardinality(orders) <> cardinality(p_order_ids) or array_position(orders, null) is not null then
    raise exception 'Danh sách y lệnh có mã trùng hoặc không hợp lệ';
  end if;

  perform pg_advisory_xact_lock(6, hashtext(p_idempotency_key::text));
  if exists (select 1 from public.therapeutic_status_requests where idempotency_key = p_idempotency_key) then
    if p_target_status = 'PREPARING' and not exists (
      select 1 from public.therapeutic_bom_exports where status_request_key = p_idempotency_key
    ) then
      raise exception 'Yêu cầu bắt đầu trước khi liên thông kho cần được đối soát thủ công';
    end if;
    return public.fn_update_therapeutic_order_status_without_export(
      p_batch_id, orders, p_target_status, p_idempotency_key
    );
  end if;

  select * into batch from public.production_batches
    where batch_id = p_batch_id and therapeutic_recipe_id is not null for update;
  if not found then
    raise exception 'Không tìm thấy mẻ lâm sàng có công thức khớp chính xác';
  end if;
  if p_target_status = 'PACKAGED' then
    if exists (
      select 1 from unnest(orders) id
      where not exists (
        select 1 from public.therapeutic_bom_exports e
        where e.batch_id = p_batch_id and id = any(e.order_ids)
      )
    ) then
      raise exception 'Y lệnh chưa có phiếu xuất BOM; cần đối soát trước khi đóng gói';
    end if;
    return public.fn_update_therapeutic_order_status_without_export(
      p_batch_id, orders, p_target_status, p_idempotency_key
    );
  end if;
  if (select count(*) from public.hnm_therapeutic_orders o
      where o.id = any(orders) and o.production_batch_id = p_batch_id
        and upper(coalesce(o.status, '')) = 'PENDING') <> cardinality(orders) then
    raise exception 'Các y lệnh không thuộc đúng mẻ hoặc không ở trạng thái chờ';
  end if;

  perform 1 from public.dishes where id = batch.therapeutic_recipe_id for update;
  select * into bom from public.dish_bom_versions
    where dish_id = batch.therapeutic_recipe_id and status = 'APPROVED' for update;
  if not found then
    raise exception 'Món ăn chưa có BOM được duyệt';
  end if;

  for ingredient in
    select i.ingredient_id, i.unit as bom_unit, g.unit as stock_unit,
           i.quantity_per_serving, i.waste_percent
      from public.dish_bom_items i join public.ingredients g on g.ingredient_id = i.ingredient_id
     where i.bom_version_id = bom.id order by i.ingredient_id for update of g
  loop
    if ingredient.bom_unit is distinct from ingredient.stock_unit then
      raise exception 'Đơn vị kho đã thay đổi cho nguyên liệu %', ingredient.ingredient_id;
    end if;
    amount := cardinality(orders) * ingredient.quantity_per_serving * (1 + ingredient.waste_percent / 100);
    case lower(btrim(ingredient.stock_unit))
      when 'kg' then amount := round(amount, 3);
      when 'g' then amount := round(amount, 0);
      else raise exception 'Đơn vị % chưa được hỗ trợ làm tròn BOM', ingredient.stock_unit;
    end case;
    if amount <= 0 then
      raise exception 'Định lượng nguyên liệu % sau làm tròn phải lớn hơn 0', ingredient.ingredient_id;
    end if;
    items := items || jsonb_build_array(jsonb_build_object('ingredient_id', ingredient.ingredient_id, 'quantity', amount));
  end loop;
  if jsonb_array_length(items) = 0 then
    raise exception 'BOM được duyệt không có nguyên liệu';
  end if;
  export_id := public.fn_process_export_fefo_internal(
    p_idempotency_key, 'B1-' || p_idempotency_key::text, current_date,
    'INTERNAL_B1', 'Xuất nguyên liệu cho mẻ lâm sàng ' || p_batch_id::text,
    items, array['B1', 'Hầm B1']
  );
  result := public.fn_update_therapeutic_order_status_without_export(
    p_batch_id, orders, p_target_status, p_idempotency_key
  );
  insert into public.therapeutic_bom_exports(status_request_key, batch_id, bom_version_id, export_id, order_ids, servings, items)
    values (p_idempotency_key, p_batch_id, bom.id, export_id, orders, cardinality(orders), items);
  return result;
end;
$$;


ALTER FUNCTION public.fn_update_therapeutic_order_status(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: fn_update_therapeutic_order_status_without_export(uuid, uuid[], text, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.fn_update_therapeutic_order_status_without_export(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) RETURNS uuid[]
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_user_id uuid := auth.uid();
  v_order_ids uuid[];
  v_existing public.therapeutic_status_requests%rowtype;
  v_batch public.production_batches%rowtype;
  v_order_count integer;
begin
  if v_user_id is null
     or coalesce(public.get_user_role(v_user_id), '') not in ('ADMIN', 'CHEF', 'QA') then
    raise exception 'Không có quyền cập nhật trạng thái y lệnh';
  end if;
  if p_batch_id is null
     or p_idempotency_key is null
     or coalesce(cardinality(p_order_ids), 0) = 0
     or p_target_status is null
     or p_target_status not in ('PREPARING', 'PACKAGED') then
    raise exception 'Mẻ, y lệnh, trạng thái và khóa chống trùng không hợp lệ';
  end if;

  select array_agg(order_id order by order_id)
    into v_order_ids
    from (select distinct unnest(p_order_ids) as order_id) selected;
  if cardinality(v_order_ids) <> cardinality(p_order_ids) then
    raise exception 'Danh sách y lệnh có mã trùng';
  end if;

  perform pg_advisory_xact_lock(6, hashtext(p_idempotency_key::text));
  select * into v_existing
    from public.therapeutic_status_requests
   where idempotency_key = p_idempotency_key;
  if found then
    if v_existing.batch_id is distinct from p_batch_id
       or v_existing.order_ids is distinct from v_order_ids
       or v_existing.target_status is distinct from p_target_status
       or v_existing.created_by is distinct from v_user_id then
      raise exception 'Khóa chống trùng đã được dùng cho cập nhật khác';
    end if;
    return v_existing.order_ids;
  end if;

  select * into v_batch
    from public.production_batches
   where batch_id = p_batch_id
     and therapeutic_recipe_id is not null
   for update;
  if not found then
    raise exception 'Không tìm thấy mẻ lâm sàng có công thức khớp chính xác';
  end if;

  select count(*)::integer
    into v_order_count
    from public.hnm_therapeutic_orders orders
   where orders.id = any(v_order_ids)
     and orders.production_batch_id = p_batch_id
     and case
       when p_target_status = 'PREPARING'
       then upper(coalesce(orders.status, '')) = 'PENDING'
       else upper(coalesce(orders.status, '')) in ('PROCESSING', 'PREPARING')
     end;
  if v_order_count <> cardinality(v_order_ids) then
    raise exception 'Các y lệnh không thuộc đúng mẻ hoặc không ở trạng thái chuyển tiếp hợp lệ';
  end if;

  perform set_config('hnm.therapeutic_status_rpc', 'on', true);
  update public.hnm_therapeutic_orders
     set status = case when p_target_status = 'PREPARING' then 'Processing' else 'PACKAGED' end
   where id = any(v_order_ids)
     and production_batch_id = p_batch_id;

  perform set_config('hnm.therapeutic_status_rpc', 'off', true);

  insert into public.therapeutic_status_requests (
    idempotency_key, batch_id, order_ids, target_status, created_by
  )
  values (p_idempotency_key, p_batch_id, v_order_ids, p_target_status, v_user_id);

  return v_order_ids;
end;
$$;


ALTER FUNCTION public.fn_update_therapeutic_order_status_without_export(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) OWNER TO postgres;

--
-- Name: dishes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dishes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    dish_id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text,
    dish_name text,
    standard_price numeric(14,2) DEFAULT 0,
    cost_price numeric(14,2),
    category text,
    status text DEFAULT 'ACTIVE'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    selling_price numeric(14,2) DEFAULT 0,
    meal_session character varying(50),
    diet_type character varying(50)
);


ALTER TABLE public.dishes OWNER TO postgres;

--
-- Name: get_all_dishes(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_all_dishes() RETURNS SETOF public.dishes
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT * FROM public.dishes ORDER BY name ASC;
$$;


ALTER FUNCTION public.get_all_dishes() OWNER TO postgres;

--
-- Name: get_user_role(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_user_role(user_id uuid DEFAULT auth.uid()) RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  select coalesce(
    (
      select ur.role
      from public.user_roles ur
      where ur.id = coalesce(user_id, auth.uid())
    ),
    'VIEWER'
  )
$$;


ALTER FUNCTION public.get_user_role(user_id uuid) OWNER TO postgres;

--
-- Name: log_audit_event(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.log_audit_event() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
    v_record_id TEXT;
    v_user_email TEXT;
BEGIN
    -- Tự động tìm ID của bản ghi (Hỗ trợ cả bảng dùng 'id', 'product_id', 'supplier_id', 'batch_code'...)
    IF TG_OP = 'DELETE' THEN
        v_record_id := COALESCE(
            to_jsonb(OLD)->>'id', to_jsonb(OLD)->>'product_id', to_jsonb(OLD)->>'supplier_id', 
            to_jsonb(OLD)->>'ingredient_id', to_jsonb(OLD)->>'batch_code', to_jsonb(OLD)->>'staff_code', 
            to_jsonb(OLD)->>'export_code', 'unknown'
        );
    ELSE
        v_record_id := COALESCE(
            to_jsonb(NEW)->>'id', to_jsonb(NEW)->>'product_id', to_jsonb(NEW)->>'supplier_id', 
            to_jsonb(NEW)->>'ingredient_id', to_jsonb(NEW)->>'batch_code', to_jsonb(NEW)->>'staff_code', 
            to_jsonb(NEW)->>'export_code', 'unknown'
        );
    END IF;

    -- Lấy email người dùng (nếu có)
    BEGIN
        SELECT email INTO v_user_email FROM auth.users WHERE id = auth.uid();
    EXCEPTION WHEN OTHERS THEN
        v_user_email := 'unknown';
    END;

    -- Ghi vào bảng audit_logs
    INSERT INTO public.audit_logs (user_id, user_email, action, table_name, record_id, old_data, new_data)
    VALUES (
        auth.uid(),
        v_user_email,
        TG_OP,
        TG_TABLE_NAME,
        v_record_id,
        CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
        CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
    );
    
    RETURN COALESCE(NEW, OLD);
EXCEPTION WHEN OTHERS THEN
    RETURN COALESCE(NEW, OLD); -- Nếu lỗi ghi log, không chặn giao dịch chính
END;
$$;


ALTER FUNCTION public.log_audit_event() OWNER TO postgres;

--
-- Name: protect_delivered_therapeutic_order(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.protect_delivered_therapeutic_order() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_batch_status text;
  v_batch_delivered_qty numeric;
begin
  if lower(coalesce(old.status, '')) = 'delivered' then
    raise exception 'Không thể xóa y lệnh đã giao';
  end if;
  if old.production_batch_id is not null then
    select status, delivered_qty
      into v_batch_status, v_batch_delivered_qty
      from public.production_batches
     where batch_id = old.production_batch_id
     for update;
    if found and (v_batch_status <> 'PENDING' or coalesce(v_batch_delivered_qty, 0) > 0) then
      raise exception 'Không thể xóa y lệnh sau khi mẻ Bếp B1 bắt đầu';
    end if;
  end if;
  return old;
end;
$$;


ALTER FUNCTION public.protect_delivered_therapeutic_order() OWNER TO postgres;

--
-- Name: protect_therapeutic_batch(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.protect_therapeutic_batch() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public', 'pg_temp'
    AS $$
begin
  if pg_trigger_depth() = 1
     and current_setting('hnm.therapeutic_delivery_rpc', true) is distinct from 'on'
     and (
       (tg_op <> 'INSERT' and old.therapeutic_recipe_id is not null)
       or (tg_op <> 'DELETE' and new.therapeutic_recipe_id is not null)
     ) then
    raise exception 'Mẻ lâm sàng chỉ được thay đổi qua quy trình y lệnh Bếp B1';
  end if;
  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;


ALTER FUNCTION public.protect_therapeutic_batch() OWNER TO postgres;

--
-- Name: refresh_therapeutic_batch_target(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.refresh_therapeutic_batch_target() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_target_qty integer;
  v_old_batch_id uuid;
begin
  v_old_batch_id := old.production_batch_id;
  if v_old_batch_id is null then
    if tg_op = 'DELETE' then return old; end if;
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if old.production_batch_id is not distinct from new.production_batch_id
       and lower(coalesce(old.status, '')) not in ('cancelled', 'canceled')
       and lower(coalesce(new.status, '')) not in ('cancelled', 'canceled') then
      return new;
    end if;
  end if;

  select count(*)::integer
    into v_target_qty
    from public.hnm_therapeutic_orders
   where production_batch_id = v_old_batch_id
     and lower(coalesce(status, '')) not in ('cancelled', 'canceled');

  if v_target_qty = 0 then
    update public.production_batches
       set status = 'CANCELLED',
           updated_at = now()
     where batch_id = v_old_batch_id
       and status = 'PENDING';
  else
    update public.production_batches
       set target_qty = v_target_qty,
           quantity = v_target_qty,
           updated_at = now()
     where batch_id = v_old_batch_id
       and status = 'PENDING';
  end if;

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;


ALTER FUNCTION public.refresh_therapeutic_batch_target() OWNER TO postgres;

--
-- Name: sync_dish_names(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.sync_dish_names() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  if new.name is null then new.name := new.dish_name; end if;
  if new.dish_name is null then new.dish_name := new.name; end if;
  if new.cost_price is null then new.cost_price := new.standard_price; end if;
  new.updated_at := now();
  return new;
end;
$$;


ALTER FUNCTION public.sync_dish_names() OWNER TO postgres;

--
-- Name: sync_ingredient_names(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.sync_ingredient_names() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'public'
    AS $$
begin
  if new.item_name is null and new.ingredient_name is not null then
    new.item_name := new.ingredient_name;
  end if;
  if new.ingredient_name is null and new.item_name is not null then
    new.ingredient_name := new.item_name;
  end if;
  if new.import_price is null and new.standard_price is not null then
    new.import_price := new.standard_price;
  end if;
  if new.unit_of_measure is null and new.unit is not null then
    new.unit_of_measure := new.unit;
  end if;
  return new;
end;
$$;


ALTER FUNCTION public.sync_ingredient_names() OWNER TO postgres;

--
-- Name: sync_product_names(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.sync_product_names() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
  if new.name is null or btrim(new.name) = '' then new.name := new.product_name; end if;
  if new.product_name is null or btrim(new.product_name) = '' then new.product_name := new.name; end if;
  if new.product_price is null then new.product_price := new.price; end if;
  if new.price is null then new.price := new.product_price; end if;
  new.updated_at := now();
  return new;
end;
$$;


ALTER FUNCTION public.sync_product_names() OWNER TO postgres;

--
-- Name: sync_staff_profiles(jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.sync_staff_profiles(staff_data jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
BEGIN
    INSERT INTO public.hnm_staff_profiles (
        employee_code, full_name, department, job_title, base_salary, status
    )
    SELECT 
        item->>'employee_code', 
        item->>'full_name', 
        item->>'department', 
        item->>'job_title', 
        (item->>'base_salary')::numeric, 
        item->>'status'
    FROM jsonb_array_elements(staff_data) AS item
    ON CONFLICT (employee_code) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        department = EXCLUDED.department,
        job_title = EXCLUDED.job_title,
        base_salary = EXCLUDED.base_salary,
        status = EXCLUDED.status,
        updated_at = timezone('utc'::text, now());
END;
$$;


ALTER FUNCTION public.sync_staff_profiles(staff_data jsonb) OWNER TO postgres;

--
-- Name: sync_therapeutic_batch_status(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.sync_therapeutic_batch_status() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
declare
  v_batch_id uuid := coalesce(new.production_batch_id, old.production_batch_id);
  v_status text;
  v_total integer;
begin
  if v_batch_id is null then
    return new;
  end if;

  select count(*)::integer,
         case
           when bool_and(lower(coalesce(status, '')) = 'delivered') then 'DELIVERED'
           when bool_and(lower(coalesce(status, '')) in ('delivered', 'packaged')) then 'PACKAGED'
           when bool_or(upper(coalesce(status, '')) in ('PROCESSING', 'PREPARING')) then 'PREPARING'
           else 'PENDING'
         end
    into v_total, v_status
    from public.hnm_therapeutic_orders
   where production_batch_id = v_batch_id
     and lower(coalesce(status, '')) not in ('cancelled', 'canceled');

  if v_total > 0 then
    update public.production_batches
       set status = v_status,
           updated_at = now()
     where batch_id = v_batch_id
       and therapeutic_recipe_id is not null
       and status <> 'CANCELLED';
  end if;
  return new;
end;
$$;


ALTER FUNCTION public.sync_therapeutic_batch_status() OWNER TO postgres;

--
-- Name: validate_po_supplier_contract(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.validate_po_supplier_contract() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
declare
  v_supplier_id text;
  v_order_date date;
  v_item record;
  v_contract_price numeric;
begin
  if new.status not in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED')
    or old.status in ('RECEIVED', 'COMPLETED_IMPORT', 'COMPLETED') then
    return new;
  end if;

  v_supplier_id := to_jsonb(new)->>'supplier_id';
  v_order_date := coalesce(nullif(to_jsonb(new)->>'order_date', '')::date, current_date);

  for v_item in
    select ingredient_id, unit_price
    from public.purchase_order_details
    where po_id = new.po_id
  loop
    select contract_unit_price
    into v_contract_price
    from public.confidential_supplier_contracts
    where supplier_id = v_supplier_id
      and ingredient_id = v_item.ingredient_id::text
      and is_active
      and effective_from <= v_order_date
      and (effective_to is null or effective_to >= v_order_date)
    order by effective_from desc, created_at desc
    limit 1;

    if v_contract_price is not null
      and abs(v_item.unit_price - v_contract_price) > 0.01 then
      raise exception 'Đơn giá PO không khớp hợp đồng đang hiệu lực cho nguyên liệu %',
        v_item.ingredient_id;
    end if;
  end loop;

  return new;
end;
$$;


ALTER FUNCTION public.validate_po_supplier_contract() OWNER TO postgres;

--
-- Name: apply_rls(jsonb, integer); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.apply_rls(wal jsonb, max_record_bytes integer DEFAULT (1024 * 1024)) RETURNS SETOF realtime.wal_rls
    LANGUAGE plpgsql
    AS $$
declare
    -- Regclass of the table e.g. public.notes
    entity_ regclass = (quote_ident(wal ->> 'schema') || '.' || quote_ident(wal ->> 'table'))::regclass;

    -- I, U, D, T: insert, update ...
    action realtime.action = (
        case wal ->> 'action'
            when 'I' then 'INSERT'
            when 'U' then 'UPDATE'
            when 'D' then 'DELETE'
            else 'ERROR'
        end
    );

    -- Is row level security enabled for the table
    is_rls_enabled bool = relrowsecurity from pg_class where oid = entity_;

    subscriptions realtime.subscription[] = array_agg(subs)
        from
            realtime.subscription subs
        where
            subs.entity = entity_
            -- Filter by action early - only get subscriptions interested in this action
            -- action_filter column can be: '*' (all), 'INSERT', 'UPDATE', or 'DELETE'
            and (subs.action_filter = '*' or subs.action_filter = action::text);

    -- Subscription vars
    working_role regrole;
    working_selected_columns text[];
    claimed_role regrole;
    claims jsonb;

    subscription_id uuid;
    subscription_has_access bool;
    visible_to_subscription_ids uuid[] = '{}';

    -- structured info for wal's columns
    columns realtime.wal_column[];
    -- previous identity values for update/delete
    old_columns realtime.wal_column[];

    -- the same values as wal2json sent them, which is what filters compare against
    raw_columns realtime.wal_column[] =
        array_agg((x->>'name', x->>'type', x->>'typeoid', x->'value', null, null)::realtime.wal_column)
        from jsonb_array_elements(wal -> 'columns') x;
    raw_old_columns realtime.wal_column[] =
        array_agg((x->>'name', x->>'type', x->>'typeoid', x->'value', null, null)::realtime.wal_column)
        from jsonb_array_elements(wal -> 'identity') x;

    error_record_exceeds_max_size boolean = octet_length(wal::text) > max_record_bytes;

    -- Primary jsonb output for record
    output jsonb;

    -- Loop record for iterating unique roles (outer loop)
    role_record record;
    -- Loop record for iterating unique selected_columns within a role (inner loop)
    cols_record record;
    -- Subscription ids visible at the role level (before fanning out by selected_columns)
    visible_role_sub_ids uuid[] = '{}';

begin
    perform set_config('role', null, true);

    columns =
        array_agg(
            (
                x->>'name',
                x->>'type',
                x->>'typeoid',
                realtime.cast(
                    (x->'value') #>> '{}',
                    coalesce(
                        (x->>'typeoid')::regtype, -- null when wal2json version <= 2.4
                        (x->>'type')::regtype
                    )
                ),
                (pks ->> 'name') is not null,
                true
            )::realtime.wal_column
        )
        from
            jsonb_array_elements(wal -> 'columns') x
            left join jsonb_array_elements(wal -> 'pk') pks
                on (x ->> 'name') = (pks ->> 'name');

    old_columns =
        array_agg(
            (
                x->>'name',
                x->>'type',
                x->>'typeoid',
                realtime.cast(
                    (x->'value') #>> '{}',
                    coalesce(
                        (x->>'typeoid')::regtype, -- null when wal2json version <= 2.4
                        (x->>'type')::regtype
                    )
                ),
                (pks ->> 'name') is not null,
                true
            )::realtime.wal_column
        )
        from
            jsonb_array_elements(wal -> 'identity') x
            left join jsonb_array_elements(wal -> 'pk') pks
                on (x ->> 'name') = (pks ->> 'name');

    for role_record in
        select claims_role
        from (select distinct claims_role from unnest(subscriptions)) t
        order by claims_role::text
    loop
        working_role := role_record.claims_role;

        -- Update `is_selectable` for columns and old_columns (once per role)
        columns =
            array_agg(
                (
                    c.name,
                    c.type_name,
                    c.type_oid,
                    c.value,
                    c.is_pkey,
                    pg_catalog.has_column_privilege(working_role, entity_, c.name, 'SELECT')
                )::realtime.wal_column
            )
            from
                unnest(columns) c;

        old_columns =
                array_agg(
                    (
                        c.name,
                        c.type_name,
                        c.type_oid,
                        c.value,
                        c.is_pkey,
                        pg_catalog.has_column_privilege(working_role, entity_, c.name, 'SELECT')
                    )::realtime.wal_column
                )
                from
                    unnest(old_columns) c;

        if action <> 'DELETE' and count(1) = 0 from unnest(columns) c where c.is_pkey then
            -- Fan out 400 error per distinct selected_columns for this role
            for cols_record in
                select selected_columns
                from (select distinct selected_columns from unnest(subscriptions) s where s.claims_role = working_role) t
                order by coalesce(array_to_string(selected_columns, ','), '')
            loop
                working_selected_columns := cols_record.selected_columns;
                return next (
                    jsonb_build_object(
                        'schema', wal ->> 'schema',
                        'table', wal ->> 'table',
                        'type', action
                    ),
                    is_rls_enabled,
                    (select array_agg(s.subscription_id) from unnest(subscriptions) as s where s.claims_role = working_role and (s.selected_columns is not distinct from working_selected_columns)),
                    array['Error 400: Bad Request, no primary key']
                )::realtime.wal_rls;
            end loop;

        -- The claims role does not have SELECT permission to the primary key of entity
        elsif action <> 'DELETE' and sum(c.is_selectable::int) <> count(1) from unnest(columns) c where c.is_pkey then
            -- Fan out 401 error per distinct selected_columns for this role
            for cols_record in
                select selected_columns
                from (select distinct selected_columns from unnest(subscriptions) s where s.claims_role = working_role) t
                order by coalesce(array_to_string(selected_columns, ','), '')
            loop
                working_selected_columns := cols_record.selected_columns;
                return next (
                    jsonb_build_object(
                        'schema', wal ->> 'schema',
                        'table', wal ->> 'table',
                        'type', action
                    ),
                    is_rls_enabled,
                    (select array_agg(s.subscription_id) from unnest(subscriptions) as s where s.claims_role = working_role and (s.selected_columns is not distinct from working_selected_columns)),
                    array['Error 401: Unauthorized']
                )::realtime.wal_rls;
            end loop;

        else
            -- Create the prepared statement (once per role)
            if is_rls_enabled and action <> 'DELETE' then
                if (select 1 from pg_prepared_statements where name = 'walrus_rls_stmt' limit 1) > 0 then
                    deallocate walrus_rls_stmt;
                end if;
                execute realtime.build_prepared_statement_sql('walrus_rls_stmt', entity_, columns);
            end if;

            -- Collect all visible subscription IDs for this role (filter check + RLS check)
            visible_role_sub_ids = '{}';

            for subscription_id, claims in (
                    select
                        subs.subscription_id,
                        subs.claims
                    from
                        unnest(subscriptions) subs
                    where
                        subs.entity = entity_
                        and subs.claims_role = working_role
                        and (
                            realtime.is_visible_through_filters(raw_columns, subs.filters)
                            or (
                              action = 'DELETE'
                              and realtime.is_visible_through_filters(raw_old_columns, subs.filters)
                            )
                        )
            ) loop

                if not is_rls_enabled or action = 'DELETE' then
                    visible_role_sub_ids = visible_role_sub_ids || subscription_id;
                else
                    -- Check if RLS allows the role to see the record
                    perform
                        -- Trim leading and trailing quotes from working_role because set_config
                        -- doesn't recognize the role as valid if they are included
                        set_config('role', trim(both '"' from working_role::text), true),
                        set_config('request.jwt.claims', claims::text, true);

                    execute 'execute walrus_rls_stmt' into subscription_has_access;

                    -- Reset the role on every FOR..LOOP batch execution.
                    -- The first batch of 10 rows is pre-fetched using the current connection role (PG internal behaviour)
                    -- then we have to reset it again otherwise it would use the role defined in the `set_config` above
                    -- to fetch the remaining rows when rows>10, which could be a user-defined role that lacks execution grants.
                    -- The flow is:
                    --   1. run batch with conn role
                    --   2. set_config working_role
                    --   3. execute walrus
                    --   4. reset role (revert)
                    --   5. repeat
                    perform set_config('role', null, true);

                    if subscription_has_access then
                        visible_role_sub_ids = visible_role_sub_ids || subscription_id;
                    end if;
                end if;
            end loop;

            perform set_config('role', null, true);

            -- Inner loop: per distinct selected_columns for this role
            for cols_record in
                select selected_columns
                from (select distinct selected_columns from unnest(subscriptions) s where s.claims_role = working_role) t
                order by coalesce(array_to_string(selected_columns, ','), '')
            loop
                working_selected_columns := cols_record.selected_columns;

                output = jsonb_build_object(
                    'schema', wal ->> 'schema',
                    'table', wal ->> 'table',
                    'type', action,
                    'commit_timestamp', to_char(
                        ((wal ->> 'timestamp')::timestamptz at time zone 'utc'),
                        'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'
                    ),
                    'columns', (
                        select
                            jsonb_agg(
                                jsonb_build_object(
                                    'name', pa.attname,
                                    'type', pt.typname
                                )
                                order by pa.attnum asc
                            )
                        from
                            pg_attribute pa
                            join pg_type pt
                                on pa.atttypid = pt.oid
                            left join (
                                select unnest(conkey) as pkey_attnum
                                from pg_constraint
                                where conrelid = entity_ and contype = 'p'
                            ) pk on pk.pkey_attnum = pa.attnum
                        where
                            attrelid = entity_
                            and attnum > 0
                            and pg_catalog.has_column_privilege(working_role, entity_, pa.attname, 'SELECT')
                            and (working_selected_columns is null or pa.attname = any(working_selected_columns) or pk.pkey_attnum is not null)
                    )
                )
                -- Add "record" key for insert and update
                || case
                    when action in ('INSERT', 'UPDATE') then
                        jsonb_build_object(
                            'record',
                            (
                                select
                                    jsonb_object_agg(
                                        -- if unchanged toast, get column name and value from old record
                                        coalesce((c).name, (oc).name),
                                        case
                                            when (c).name is null then (oc).value
                                            else (c).value
                                        end
                                    )
                                from
                                    unnest(columns) c
                                    full outer join unnest(old_columns) oc
                                        on (c).name = (oc).name
                                where
                                    coalesce((c).is_selectable, (oc).is_selectable)
                                    and (working_selected_columns is null or coalesce((c).name, (oc).name) = any(working_selected_columns) or coalesce((c).is_pkey, (oc).is_pkey))
                                    and ( not error_record_exceeds_max_size or (octet_length((c).value::text) <= 64))
                            )
                        )
                    else '{}'::jsonb
                end
                -- Add "old_record" key for update and delete
                || case
                    when action = 'UPDATE' then
                        jsonb_build_object(
                                'old_record',
                                (
                                    select jsonb_object_agg((c).name, (c).value)
                                    from unnest(old_columns) c
                                    where
                                        (c).is_selectable
                                        and (working_selected_columns is null or (c).name = any(working_selected_columns) or (c).is_pkey)
                                        and ( not error_record_exceeds_max_size or (octet_length((c).value::text) <= 64))
                                )
                            )
                    when action = 'DELETE' then
                        jsonb_build_object(
                            'old_record',
                            (
                                select jsonb_object_agg((c).name, (c).value)
                                from unnest(old_columns) c
                                where
                                    (c).is_selectable
                                    and (working_selected_columns is null or (c).name = any(working_selected_columns) or (c).is_pkey)
                                    and ( not error_record_exceeds_max_size or (octet_length((c).value::text) <= 64))
                                    and ( not is_rls_enabled or (c).is_pkey ) -- if RLS enabled, we can't secure deletes so filter to pkey
                            )
                        )
                    else '{}'::jsonb
                end;

                -- Filter visible_role_sub_ids to those matching the current selected_columns group
                visible_to_subscription_ids = coalesce(
                    (
                        select array_agg(s.subscription_id)
                        from unnest(subscriptions) s
                        where s.claims_role = working_role
                          and (s.selected_columns is not distinct from working_selected_columns)
                          and s.subscription_id = any(visible_role_sub_ids)
                    ),
                    '{}'::uuid[]
                );

                return next (
                    output,
                    is_rls_enabled,
                    visible_to_subscription_ids,
                    case
                        when error_record_exceeds_max_size then array['Error 413: Payload Too Large']
                        else '{}'
                    end
                )::realtime.wal_rls;
            end loop;

        end if;
    end loop;

    perform set_config('role', null, true);
end;
$$;


ALTER FUNCTION realtime.apply_rls(wal jsonb, max_record_bytes integer) OWNER TO supabase_realtime_admin;

--
-- Name: authorize(text, text, text, text, text, text[], text[]); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.authorize(role_name text, topic_name text, claims text, sub text, headers text, read_extensions text[], write_extensions text[], OUT read_allowed boolean[], OUT write_allowed boolean[]) RETURNS record
    LANGUAGE plpgsql
    AS $$
declare
  probe_ids uuid[];
  probe_inserted_at timestamp := now() at time zone 'utc';
  visible_ids uuid[];
  ext text;
  allowed boolean;
begin
  -- The probe inserts are rolled back, but they still give the transaction an xid, so it ends
  -- in a commit. Nothing durable was written, so skip waiting on the WAL flush and sync standbys.
  -- Set outside the block below, whose rollback would undo it.
  perform set_config('synchronous_commit', 'off', true);

  -- The RAISE at the end of this block rolls back everything in it.
  begin
    probe_ids := array(select gen_random_uuid() from unnest(read_extensions));

    insert into realtime.messages (id, topic, extension, inserted_at, updated_at)
    select p.id, topic_name, p.extension, probe_inserted_at, probe_inserted_at
    from unnest(probe_ids, read_extensions) as p(id, extension);

    perform set_config('role', role_name, true),
            set_config('realtime.topic', topic_name, true),
            set_config('request.jwt.claims', claims, true),
            set_config('request.jwt.claim.sub', sub, true),
            set_config('request.jwt.claim.role', role_name, true),
            set_config('request.headers', headers, true);

    -- One lookup for every probe, by the full primary key.
    visible_ids := array(
      select m.id
      from realtime.messages m
      where m.inserted_at = probe_inserted_at
        and m.id = any(probe_ids));

    read_allowed := array(
      select p.id = any(visible_ids)
      from unnest(probe_ids) with ordinality as p(id, n)
      order by p.n);

    write_allowed := '{}';

    foreach ext in array write_extensions loop
      begin
        insert into realtime.messages (topic, extension, inserted_at, updated_at)
        values (topic_name, ext, now() at time zone 'utc', now() at time zone 'utc');

        allowed := true;
      exception when insufficient_privilege then
        allowed := false;
      end;

      write_allowed := write_allowed || allowed;
    end loop;

    raise sqlstate 'RTA01';
  exception when sqlstate 'RTA01' then
    null;
  end;
end;
$$;


ALTER FUNCTION realtime.authorize(role_name text, topic_name text, claims text, sub text, headers text, read_extensions text[], write_extensions text[], OUT read_allowed boolean[], OUT write_allowed boolean[]) OWNER TO supabase_realtime_admin;

--
-- Name: broadcast_changes(text, text, text, text, text, record, record, text); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text DEFAULT 'ROW'::text) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
    -- Declare a variable to hold the JSONB representation of the row
    row_data jsonb := '{}'::jsonb;
BEGIN
    IF level = 'STATEMENT' THEN
        RAISE EXCEPTION 'function can only be triggered for each row, not for each statement';
    END IF;
    -- Check the operation type and handle accordingly
    IF operation = 'INSERT' OR operation = 'UPDATE' OR operation = 'DELETE' THEN
        row_data := jsonb_build_object('old_record', OLD, 'record', NEW, 'operation', operation, 'table', table_name, 'schema', table_schema);
        PERFORM realtime.send (row_data, event_name, topic_name);
    ELSE
        RAISE EXCEPTION 'Unexpected operation type: %', operation;
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE EXCEPTION 'Failed to process the row: %', SQLERRM;
END;

$$;


ALTER FUNCTION realtime.broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text) OWNER TO supabase_realtime_admin;

--
-- Name: build_prepared_statement_sql(text, regclass, realtime.wal_column[]); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]) RETURNS text
    LANGUAGE sql
    AS $$
      /*
      Builds a sql string that, if executed, creates a prepared statement to
      tests retrive a row from *entity* by its primary key columns.
      Example
          select realtime.build_prepared_statement_sql('public.notes', '{"id"}'::text[], '{"bigint"}'::text[])
      */
          select
      'prepare ' || prepared_statement_name || ' as
          select
              exists(
                  select
                      1
                  from
                      ' || entity || '
                  where
                      ' || string_agg(quote_ident(pkc.name) || '=' || quote_nullable(pkc.value #>> '{}') , ' and ') || '
              )'
          from
              unnest(columns) pkc
          where
              pkc.is_pkey
          group by
              entity
      $$;


ALTER FUNCTION realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]) OWNER TO supabase_realtime_admin;

--
-- Name: cast(text, regtype); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime."cast"(val text, type_ regtype) RETURNS jsonb
    LANGUAGE plpgsql IMMUTABLE
    AS $$
declare
  res jsonb;
begin
  if type_::text = 'bytea' then
    return to_jsonb(val);
  end if;
  execute format('select to_jsonb(%L::'|| type_::text || ')', val) into res;
  return res;
end
$$;


ALTER FUNCTION realtime."cast"(val text, type_ regtype) OWNER TO supabase_realtime_admin;

--
-- Name: check_equality_op(realtime.equality_op, regtype, text, text); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text) RETURNS boolean
    LANGUAGE plpgsql IMMUTABLE
    AS $$
/*
Casts *val_1* and *val_2* as type *type_* and check the *op* condition for truthiness
*/
declare
    op_symbol text = (
        case
            when op = 'eq' then '='
            when op = 'neq' then '!='
            when op = 'lt' then '<'
            when op = 'lte' then '<='
            when op = 'gt' then '>'
            when op = 'gte' then '>='
            when op = 'in' then '= any'
            else 'UNKNOWN OP'
        end
    );
    res boolean;
begin
    execute format(
        'select %L::'|| type_::text || ' ' || op_symbol
        || ' ( %L::'
        || (
            case
                when op = 'in' then type_::text || '[]'
                else type_::text end
        )
        || ')', val_1, val_2) into res;
    return res;
end;
$$;


ALTER FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text) OWNER TO supabase_realtime_admin;

--
-- Name: check_equality_op(realtime.equality_op, regtype, text, text, boolean); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean) RETURNS boolean
    LANGUAGE plpgsql STABLE
    AS $$
declare
    op_symbol text;
    res boolean;
begin
    -- IS DISTINCT FROM / IS NOT DISTINCT FROM: infix, both sides typed literals
    if op = 'isdistinct' then
        execute format(
            'select %L::%s %s %L::%s',
            val_1,
            type_::text,
            case when negate then 'IS NOT DISTINCT FROM' else 'IS DISTINCT FROM' end,
            val_2,
            type_::text
        ) into res;
        return res;
    end if;

    -- IS requires a keyword RHS (NULL, TRUE, FALSE, UNKNOWN), not a typed literal
    if op = 'is' then
        if val_2 not in ('null', 'true', 'false', 'unknown') then
            raise exception 'invalid value for is filter: must be null, true, false, or unknown';
        end if;
        execute format(
            'select %L::%s %s %s',
            val_1,
            type_::text,
            case when negate then 'IS NOT' else 'IS' end,
            upper(val_2)
        ) into res;
        return res;
    end if;

    op_symbol = case
        when op = 'eq'    then '='
        when op = 'neq'   then '!='
        when op = 'lt'    then '<'
        when op = 'lte'   then '<='
        when op = 'gt'    then '>'
        when op = 'gte'   then '>='
        when op = 'in'    then '= any'
        when op = 'like'   then 'LIKE'
        when op = 'ilike'  then 'ILIKE'
        when op = 'match'  then '~'
        when op = 'imatch' then '~*'
        else null
    end;

    if op_symbol is null then
        raise exception 'unsupported equality operator: %', op::text;
    end if;

    execute format(
        'select %L::%s %s (%L::%s)',
        val_1,
        type_::text,
        op_symbol,
        val_2,
        case when op = 'in' then type_::text || '[]' else type_::text end
    ) into res;

    return case when negate then not res else res end;
end;
$$;


ALTER FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean) OWNER TO supabase_realtime_admin;

--
-- Name: filters_hash(realtime.user_defined_filter[]); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.filters_hash(filters realtime.user_defined_filter[]) RETURNS bytea
    LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
    AS $$
  select pg_catalog.int8send(pg_catalog.hash_array_extended(filters, 0))
      || pg_catalog.int8send(pg_catalog.hash_array_extended(filters, 1))
$$;


ALTER FUNCTION realtime.filters_hash(filters realtime.user_defined_filter[]) OWNER TO supabase_realtime_admin;

--
-- Name: is_visible_through_filters(realtime.wal_column[], realtime.user_defined_filter[]); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
    select
        filters is null
        or array_length(filters, 1) is null
        or coalesce(
            count(col.name) = count(1)
            and sum(
                realtime.check_equality_op(
                    op:=f.op,
                    type_:=coalesce(col.type_oid::regtype, col.type_name::regtype),
                    val_1:=col.value #>> '{}',
                    val_2:=f.value,
                    negate:=coalesce(f.negate, false)
                )::int
            ) filter (where col.name is not null) = count(col.name),
            false
        )
    from
        unnest(filters) f
        left join unnest(columns) col
            on f.column_name = col.name;
$$;


ALTER FUNCTION realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]) OWNER TO supabase_realtime_admin;

--
-- Name: list_changes(name, name, integer, integer); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.list_changes(publication name, slot_name name, max_changes integer, max_record_bytes integer) RETURNS TABLE(wal jsonb, is_rls_enabled boolean, subscription_ids uuid[], errors text[], slot_changes_count bigint)
    LANGUAGE sql
    SET log_min_messages TO 'fatal'
    AS $$
  WITH pub AS (
    SELECT
      concat_ws(
        ',',
        CASE WHEN bool_or(pubinsert) THEN 'insert' ELSE NULL END,
        CASE WHEN bool_or(pubupdate) THEN 'update' ELSE NULL END,
        CASE WHEN bool_or(pubdelete) THEN 'delete' ELSE NULL END
      ) AS w2j_actions,
      coalesce(
        string_agg(
          realtime.quote_wal2json(format('%I.%I', schemaname, tablename)::regclass),
          ','
        ) filter (WHERE ppt.tablename IS NOT NULL),
        ''
      ) AS w2j_add_tables
    FROM pg_publication pp
    LEFT JOIN pg_publication_tables ppt ON pp.pubname = ppt.pubname
    WHERE pp.pubname = publication
    GROUP BY pp.pubname
    LIMIT 1
  ),
  -- MATERIALIZED ensures pg_logical_slot_get_changes is called exactly once
  w2j AS MATERIALIZED (
    SELECT x.*, pub.w2j_add_tables
    FROM pub,
         pg_logical_slot_get_changes(
           slot_name, null, max_changes,
           'include-pk', 'true',
           'include-transaction', 'false',
           'include-timestamp', 'true',
           'include-type-oids', 'true',
           'format-version', '2',
           'actions', pub.w2j_actions,
           'add-tables', pub.w2j_add_tables
         ) x
  ),
  slot_count AS (
    SELECT count(*)::bigint AS cnt
    FROM w2j
    WHERE w2j.w2j_add_tables <> ''
  ),
  rls_filtered AS (
    SELECT xyz.wal, xyz.is_rls_enabled, xyz.subscription_ids, xyz.errors
    FROM w2j,
         realtime.apply_rls(
           wal := w2j.data::jsonb,
           max_record_bytes := max_record_bytes
         ) xyz(wal, is_rls_enabled, subscription_ids, errors)
    WHERE w2j.w2j_add_tables <> ''
      AND xyz.subscription_ids[1] IS NOT NULL
  )
  SELECT rf.wal, rf.is_rls_enabled, rf.subscription_ids, rf.errors, sc.cnt
  FROM rls_filtered rf, slot_count sc

  UNION ALL

  SELECT null, null, null, null, sc.cnt
  FROM slot_count sc
  WHERE NOT EXISTS (SELECT 1 FROM rls_filtered)
$$;


ALTER FUNCTION realtime.list_changes(publication name, slot_name name, max_changes integer, max_record_bytes integer) OWNER TO supabase_realtime_admin;

--
-- Name: list_changes_sync(name, name, integer, integer); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.list_changes_sync(publication name, slot_name name, max_changes integer, max_record_bytes integer) RETURNS TABLE(wal jsonb, is_rls_enabled boolean, subscription_ids uuid[], errors text[], slot_changes_count bigint)
    LANGUAGE sql
    SET log_min_messages TO 'fatal'
    AS $$
  WITH pub AS (
    SELECT
      concat_ws(
        ',',
        CASE WHEN bool_or(pubinsert) THEN 'insert' ELSE NULL END,
        CASE WHEN bool_or(pubupdate) THEN 'update' ELSE NULL END,
        CASE WHEN bool_or(pubdelete) THEN 'delete' ELSE NULL END
      ) AS w2j_actions,
      coalesce(
        string_agg(
          realtime.quote_wal2json(format('%I.%I', schemaname, tablename)::regclass),
          ','
        ) filter (WHERE ppt.tablename IS NOT NULL),
        ''
      ) AS w2j_add_tables
    FROM pg_publication pp
    LEFT JOIN pg_publication_tables ppt ON pp.pubname = ppt.pubname
    WHERE pp.pubname = publication
    GROUP BY pp.pubname
    LIMIT 1
  ),
  -- MATERIALIZED ensures the slot is read exactly once.
  consumed AS MATERIALIZED (
    SELECT x.*, pub.w2j_add_tables
    FROM pub,
         realtime.settled_changes(
           slot_name, max_changes,
           'include-pk', 'true',
           'include-transaction', 'false',
           'include-timestamp', 'true',
           'include-type-oids', 'true',
           'format-version', '2',
           'actions', pub.w2j_actions,
           'add-tables', pub.w2j_add_tables
         ) x
  ),
  slot_count AS (
    SELECT count(*)::bigint AS cnt
    FROM consumed
    WHERE consumed.w2j_add_tables <> ''
  ),
  rls_filtered AS (
    SELECT xyz.wal, xyz.is_rls_enabled, xyz.subscription_ids, xyz.errors
    FROM consumed,
         realtime.apply_rls(
           wal := consumed.data::jsonb,
           max_record_bytes := max_record_bytes
         ) xyz(wal, is_rls_enabled, subscription_ids, errors)
    WHERE consumed.w2j_add_tables <> ''
      AND xyz.subscription_ids[1] IS NOT NULL
  )
  SELECT rf.wal, rf.is_rls_enabled, rf.subscription_ids, rf.errors, sc.cnt
  FROM rls_filtered rf, slot_count sc

  UNION ALL

  SELECT null, null, null, null, sc.cnt
  FROM slot_count sc
  WHERE NOT EXISTS (SELECT 1 FROM rls_filtered)
$$;


ALTER FUNCTION realtime.list_changes_sync(publication name, slot_name name, max_changes integer, max_record_bytes integer) OWNER TO supabase_realtime_admin;

--
-- Name: quote_wal2json(regclass); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.quote_wal2json(entity regclass) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT
    AS $$
  SELECT
    realtime.wal2json_escape_identifier(nsp.nspname::text)
    || '.'
    || realtime.wal2json_escape_identifier(pc.relname::text)
  FROM pg_class pc
  JOIN pg_namespace nsp ON pc.relnamespace = nsp.oid
  WHERE pc.oid = entity
$$;


ALTER FUNCTION realtime.quote_wal2json(entity regclass) OWNER TO supabase_realtime_admin;

--
-- Name: send(jsonb, text, text, boolean); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.send(payload jsonb, event text, topic text, private boolean DEFAULT true) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  generated_id uuid;
  final_payload jsonb;
BEGIN
  BEGIN
    generated_id := gen_random_uuid();

    -- Check if payload has an 'id' key, if not, add the generated UUID
    IF payload ? 'id' THEN
      final_payload := payload;
    ELSE
      final_payload := jsonb_set(payload, '{id}', to_jsonb(generated_id));
    END IF;

    -- Set the topic configuration
    EXECUTE format('SET LOCAL realtime.topic TO %L', topic);

    INSERT INTO realtime.messages (id, payload, event, topic, private, extension)
    VALUES (generated_id, final_payload, event, topic, private, 'broadcast');
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'WarnSendingBroadcastMessage: %', SQLERRM;
  END;
END;
$$;


ALTER FUNCTION realtime.send(payload jsonb, event text, topic text, private boolean) OWNER TO supabase_realtime_admin;

--
-- Name: send_binary(bytea, text, text, boolean); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.send_binary(payload bytea, event text, topic text, private boolean DEFAULT true) RETURNS void
    LANGUAGE plpgsql
    AS $$
DECLARE
  generated_id uuid;
BEGIN
  BEGIN
    generated_id := gen_random_uuid();

    EXECUTE format('SET LOCAL realtime.topic TO %L', topic);

    INSERT INTO realtime.messages (id, binary_payload, event, topic, private, extension)
    VALUES (generated_id, payload, event, topic, private, 'broadcast');
  EXCEPTION
    WHEN OTHERS THEN
      RAISE WARNING 'WarnSendingBroadcastMessage: %', SQLERRM;
  END;
END;
$$;


ALTER FUNCTION realtime.send_binary(payload bytea, event text, topic text, private boolean) OWNER TO supabase_realtime_admin;

--
-- Name: settled_changes(name, integer, text[]); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.settled_changes(slot_name name, max_changes integer, VARIADIC opts text[]) RETURNS TABLE(lsn pg_lsn, xid xid, data text)
    LANGUAGE plpgsql
    AS $$
declare
  upto pg_lsn;
  total bigint;
  xids xid[];
  starts bigint[];
  snapshot pg_snapshot;
  running_xids xid[];
  xmax_age int;
  cut bigint;
begin
  -- Each statement in a volatile function takes its own snapshot, which is what lets the
  -- check below see a writer that was still in flight when the peek ran. Under REPEATABLE
  -- READ the snapshot never advances, so a deferred change would never be released.
  if current_setting('transaction_isolation') <> 'read committed' then
    raise exception 'realtime.settled_changes requires READ COMMITTED';
  end if;

  -- The peek and the read below cover the same WAL, so the read cannot reach a commit the
  -- check never saw.
  upto := pg_current_wal_flush_lsn();

  -- One entry per transaction, in commit order: its xid and the position of its first
  -- change. The peek uses the caller's own options, so max_changes counts exactly what the
  -- read counts. A non-transactional logical message is emitted as soon as it is decoded,
  -- tagged with the xid of whatever transaction wrote it, so it does not mark where that
  -- transaction starts.
  select coalesce(sum(g.n), 0),
         array_agg(g.x order by g.first) filter (where g.first is not null),
         array_agg(g.first order by g.first) filter (where g.first is not null)
    into total, xids, starts
    from (
      select p.xid as x, count(*) as n,
             min(p.ord) filter (where not case
               when starts_with(p.data, '{"action":"M"') then (p.data::jsonb->>'transactional')::boolean is false
               else false
             end) as first
      from pg_logical_slot_peek_changes(slot_name, upto, max_changes, variadic opts)
           with ordinality as p(lsn, xid, data, ord)
      group by p.xid
    ) g;

  -- Nothing for the caller, but the slot still has to move past what the peek covered.
  if total = 0 then
    perform pg_replication_slot_advance(slot_name, upto);
    return;
  end if;

  if xids is not null then
    -- Taken after the peek is materialized, so a writer that was still in flight during
    -- decoding is guaranteed to show up here.
    snapshot := pg_current_snapshot();

    -- A commit record reaches the WAL before the writer leaves the proc array, so a change
    -- can be decoded while its row is invisible. apply_rls would resolve a policy against a
    -- row it cannot see and authorize it for nobody, while the read consumed it regardless.
    --
    -- xip lists transactions running when the snapshot was taken. It does not cover a writer
    -- whose xid sits at or beyond xmax, which never appears there, so the horizon is checked
    -- too. age() counts backwards from the current xid and so compares correctly across
    -- wraparound.
    select coalesce(array_agg(running.x::xid), array[]::xid[])
      into running_xids
      from pg_snapshot_xip(snapshot) running(x);
    xmax_age := age(pg_snapshot_xmax(snapshot)::xid);

    select min(u.s) into cut
      from unnest(xids, starts) as u(x, s)
      where u.x = any(running_xids) or age(u.x) <= xmax_age;
  end if;

  -- The read stops right after the commit that brings its count to upto_nchanges, so the
  -- count of changes in front of the first unsettled transaction stops it just before that
  -- transaction.
  if cut is null then
    return query
      select p.* from pg_logical_slot_get_changes(slot_name, upto, max_changes, variadic opts) p;
  elsif cut > 1 then
    return query
      select p.* from pg_logical_slot_get_changes(slot_name, upto, (cut - 1)::int, variadic opts) p;
  end if;
end;
$$;


ALTER FUNCTION realtime.settled_changes(slot_name name, max_changes integer, VARIADIC opts text[]) OWNER TO supabase_realtime_admin;

--
-- Name: subscription_check_filters(); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.subscription_check_filters() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
declare
    col_names text[] = coalesce(
            array_agg(a.attname order by a.attnum),
            '{}'::text[]
        )
        from
            pg_catalog.pg_attribute a
        where
            a.attrelid = new.entity
            and a.attnum > 0
            and not a.attisdropped
            and pg_catalog.has_column_privilege(
                (new.claims ->> 'role'),
                a.attrelid,
                a.attnum,
                'SELECT'
            );
    filter realtime.user_defined_filter;
    col_type regtype;
    in_val jsonb;
    selected_col text;
begin
    for filter in select * from unnest(new.filters) loop
        if not filter.column_name = any(col_names) then
            raise exception 'invalid column for filter %', filter.column_name;
        end if;

        col_type = (
            select atttypid::regtype
            from pg_catalog.pg_attribute
            where attrelid = new.entity
                  and attname = filter.column_name
        );
        if col_type is null then
            raise exception 'failed to lookup type for column %', filter.column_name;
        end if;

        if filter.op = 'in'::realtime.equality_op then
            in_val = realtime.cast(filter.value, (col_type::text || '[]')::regtype);
            if coalesce(jsonb_array_length(in_val), 0) > 100 then
                raise exception 'too many values for `in` filter. Maximum 100';
            end if;
        elsif filter.op = 'is'::realtime.equality_op then
            -- `is` requires a keyword RHS rather than a typed literal
            if filter.value not in ('null', 'true', 'false', 'unknown') then
                raise exception 'invalid value for is filter: must be null, true, false, or unknown';
            end if;
            -- IS NULL works for any type, but IS TRUE/FALSE/UNKNOWN require a boolean
            -- operand. Reject the non-null keywords on non-boolean columns here so they
            -- don't abort apply_rls at WAL time.
            if filter.value <> 'null' and col_type <> 'boolean'::regtype then
                raise exception 'is % filter requires a boolean column, got %', filter.value, col_type::text;
            end if;
        elsif filter.op in ('like'::realtime.equality_op, 'ilike'::realtime.equality_op) then
            -- like/ilike apply the text pattern operator (~~); reject column types that
            -- have no such operator instead of failing at WAL time
            if not exists (
                select 1 from pg_catalog.pg_operator
                where oprname = '~~' and oprleft = col_type
            ) then
                raise exception 'operator % requires a text-compatible column type, got %', filter.op::text, col_type::text;
            end if;
        elsif filter.op in ('match'::realtime.equality_op, 'imatch'::realtime.equality_op) then
            -- match/imatch apply the regex operators ~ / ~*; reject column types that have
            -- no such operator (e.g. integer) instead of failing at WAL time, mirroring the
            -- like/ilike guard above.
            if not exists (
                select 1 from pg_catalog.pg_operator
                where oprname = case when filter.op = 'imatch'::realtime.equality_op then '~*' else '~' end
                  and oprleft = col_type
                  and oprright = col_type
                  and oprresult = 'boolean'::regtype
            ) then
                raise exception 'operator % requires a text-compatible column type, got %', filter.op::text, col_type::text;
            end if;
            -- validate the regex eagerly so a bad pattern is rejected here, not inside
            -- apply_rls where it would abort the WAL stream for the entity
            begin
                perform '' ~ filter.value;
            exception when others then
                raise exception 'invalid regular expression for % filter: %', filter.op::text, sqlerrm;
            end;
        else
            -- eq/neq/lt/lte/gt/gte: value must be coercable to the type
            perform realtime.cast(filter.value, col_type);
        end if;
    end loop;

    if new.selected_columns is not null then
        for selected_col in select * from unnest(new.selected_columns) loop
            if not selected_col = any(col_names) then
                raise exception 'invalid column for select %', selected_col;
            end if;
        end loop;
    end if;

    -- Apply consistent order to filters so the unique constraint can't be tricked by a
    -- different filter order. negate is part of the sort key.
    new.filters = coalesce(
        array_agg(f order by f.column_name, f.op, f.value, f.negate),
        '{}'
    ) from unnest(new.filters) f;

    -- Normalize selected_columns order so ARRAY['a','b'] and ARRAY['b','a'] are treated
    -- as the same subscription group in apply_rls. Preserve an empty array as '{}'
    -- ("primary keys only") so it stays distinct from NULL ("all columns"); array_agg
    -- over an empty set would otherwise collapse '{}' back to NULL.
    if new.selected_columns is not null then
        new.selected_columns = coalesce(
            (
                select array_agg(c order by c)
                from unnest(new.selected_columns) c
            ),
            '{}'::text[]
        );
    end if;

    return new;
end;
$$;


ALTER FUNCTION realtime.subscription_check_filters() OWNER TO supabase_realtime_admin;

--
-- Name: to_regrole(text); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.to_regrole(role_name text) RETURNS regrole
    LANGUAGE sql IMMUTABLE
    AS $$ select role_name::regrole $$;


ALTER FUNCTION realtime.to_regrole(role_name text) OWNER TO supabase_realtime_admin;

--
-- Name: topic(); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.topic() RETURNS text
    LANGUAGE sql STABLE
    AS $$
select nullif(current_setting('realtime.topic', true), '')::text;
$$;


ALTER FUNCTION realtime.topic() OWNER TO supabase_realtime_admin;

--
-- Name: wal2json_escape_identifier(text); Type: FUNCTION; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE FUNCTION realtime.wal2json_escape_identifier(name text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT
    AS $$
  -- Prefix `\`, `,`, `.`, and any whitespace with `\`
  SELECT regexp_replace(name, '([\\,.[:space:]])', '\\\1', 'g')
$$;


ALTER FUNCTION realtime.wal2json_escape_identifier(name text) OWNER TO supabase_realtime_admin;

--
-- Name: allow_any_operation(text[]); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.allow_any_operation(expected_operations text[]) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
  WITH current_operation AS (
    SELECT storage.operation() AS raw_operation
  ),
  normalized AS (
    SELECT CASE
      WHEN raw_operation LIKE 'storage.%' THEN substr(raw_operation, 9)
      ELSE raw_operation
    END AS current_operation
    FROM current_operation
  )
  SELECT EXISTS (
    SELECT 1
    FROM normalized n
    CROSS JOIN LATERAL unnest(expected_operations) AS expected_operation
    WHERE expected_operation IS NOT NULL
      AND expected_operation <> ''
      AND n.current_operation = CASE
        WHEN expected_operation LIKE 'storage.%' THEN substr(expected_operation, 9)
        ELSE expected_operation
      END
  );
$$;


ALTER FUNCTION storage.allow_any_operation(expected_operations text[]) OWNER TO supabase_storage_admin;

--
-- Name: allow_only_operation(text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.allow_only_operation(expected_operation text) RETURNS boolean
    LANGUAGE sql STABLE
    AS $$
  WITH current_operation AS (
    SELECT storage.operation() AS raw_operation
  ),
  normalized AS (
    SELECT
      CASE
        WHEN raw_operation LIKE 'storage.%' THEN substr(raw_operation, 9)
        ELSE raw_operation
      END AS current_operation,
      CASE
        WHEN expected_operation LIKE 'storage.%' THEN substr(expected_operation, 9)
        ELSE expected_operation
      END AS requested_operation
    FROM current_operation
  )
  SELECT CASE
    WHEN requested_operation IS NULL OR requested_operation = '' THEN FALSE
    ELSE COALESCE(current_operation = requested_operation, FALSE)
  END
  FROM normalized;
$$;


ALTER FUNCTION storage.allow_only_operation(expected_operation text) OWNER TO supabase_storage_admin;

--
-- Name: can_insert_object(text, text, uuid, jsonb); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.can_insert_object(bucketid text, name text, owner uuid, metadata jsonb) RETURNS void
    LANGUAGE plpgsql
    AS $$
BEGIN
  INSERT INTO "storage"."objects" ("bucket_id", "name", "owner", "metadata") VALUES (bucketid, name, owner, metadata);
  -- hack to rollback the successful insert
  RAISE sqlstate 'PT200' using
  message = 'ROLLBACK',
  detail = 'rollback successful insert';
END
$$;


ALTER FUNCTION storage.can_insert_object(bucketid text, name text, owner uuid, metadata jsonb) OWNER TO supabase_storage_admin;

--
-- Name: delete_lifecycle_objects(uuid[]); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.delete_lifecycle_objects(object_ids uuid[]) RETURNS TABLE(id uuid, is_delete_marker boolean, metadata jsonb)
    LANGUAGE plpgsql
    AS $$
DECLARE
    object_id uuid;
    deleted_row storage.objects%ROWTYPE;
    deleted_ids uuid[];
    deleted_markers boolean[];
    deleted_metadata jsonb[];
    bulk_deleted boolean := false;
BEGIN
    -- Surface pre-existing deferred violations instead of treating them as blocked rows.
    SET CONSTRAINTS ALL IMMEDIATE;
    PERFORM set_config('storage.allow_delete_query', 'true', true);

    -- One subxact keeps the subxid cache from overflowing; rows return only once it commits.
    BEGIN
        WITH deleted AS (
            DELETE FROM storage.objects AS object_row
              WHERE object_row.id = ANY(object_ids) AND object_row.archived_at IS NOT NULL
              RETURNING object_row.id, object_row.is_delete_marker, object_row.metadata
        )
        SELECT array_agg(deleted.id), array_agg(deleted.is_delete_marker), array_agg(deleted.metadata)
          INTO deleted_ids, deleted_markers, deleted_metadata
          FROM deleted;
        bulk_deleted := true;
    EXCEPTION
        WHEN OTHERS THEN
            -- User triggers may use insufficient_privilege to block a row.
            IF SQLSTATE <> '42501' AND left(SQLSTATE, 2) IN ('08', '40', '42', '53', '55', '57', '58', 'XX') THEN
                RAISE;
            END IF;
    END;
    IF bulk_deleted THEN
        RETURN QUERY SELECT * FROM unnest(deleted_ids, deleted_markers, deleted_metadata);
        RETURN;
    END IF;

    FOREACH object_id IN ARRAY object_ids LOOP
        BEGIN
            DELETE FROM storage.objects AS object_row
              WHERE object_row.id = object_id AND object_row.archived_at IS NOT NULL
              RETURNING object_row.* INTO deleted_row;
            IF FOUND THEN
                id := deleted_row.id;
                is_delete_marker := deleted_row.is_delete_marker;
                metadata := deleted_row.metadata;
                RETURN NEXT;
            END IF;
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLSTATE <> '42501' AND left(SQLSTATE, 2) IN ('08', '40', '42', '53', '55', '57', '58', 'XX') THEN
                    RAISE;
                END IF;
        END;
    END LOOP;
END;
$$;


ALTER FUNCTION storage.delete_lifecycle_objects(object_ids uuid[]) OWNER TO supabase_storage_admin;

--
-- Name: enforce_bucket_lifecycle_service_role(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.enforce_bucket_lifecycle_service_role() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
  IF current_user::text IS DISTINCT FROM TG_ARGV[0] THEN
    -- Keep this check AFTER caller RLS accepts the proposed row. The API
    -- recognizes this exact signal after rolling back its permission probe.
    RAISE EXCEPTION 'bucket control columns may only be changed by the configured storage service role'
      USING ERRCODE = 'PST01',
            SCHEMA = TG_TABLE_SCHEMA,
            TABLE = TG_TABLE_NAME,
            CONSTRAINT = TG_NAME;
  END IF;

  RETURN NULL;
END;
$$;


ALTER FUNCTION storage.enforce_bucket_lifecycle_service_role() OWNER TO supabase_storage_admin;

--
-- Name: enforce_bucket_name_length(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.enforce_bucket_name_length() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
begin
    if length(new.name) > 100 then
        raise exception 'bucket name "%" is too long (% characters). Max is 100.', new.name, length(new.name);
    end if;
    return new;
end;
$$;


ALTER FUNCTION storage.enforce_bucket_name_length() OWNER TO supabase_storage_admin;

--
-- Name: enforce_versioning_status_transition(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.enforce_versioning_status_transition() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    IF NEW.versioning_status = OLD.versioning_status THEN
        RETURN NEW;
    END IF;

    IF NEW.versioning_status = 'DISABLED' OR
       (OLD.versioning_status = 'DISABLED' AND NEW.versioning_status = 'SUSPENDED') THEN
        RAISE EXCEPTION 'Cannot transition bucket versioning status from % to %',
            OLD.versioning_status, NEW.versioning_status;
    END IF;

    RETURN NEW;
END;
$$;


ALTER FUNCTION storage.enforce_versioning_status_transition() OWNER TO supabase_storage_admin;

--
-- Name: extension(text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.extension(name text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
    _filename text;
BEGIN
    -- Split on "/" to get path segments
    SELECT string_to_array(name, '/') INTO _parts;
    -- Get the last path segment (the actual filename)
    SELECT _parts[array_length(_parts, 1)] INTO _filename;
    -- Extract extension: reverse, split on '.', then reverse again
    RETURN reverse(split_part(reverse(_filename), '.', 1));
END
$$;


ALTER FUNCTION storage.extension(name text) OWNER TO supabase_storage_admin;

--
-- Name: filename(text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.filename(name text) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
BEGIN
    SELECT string_to_array(name, '/') INTO _parts;
    RETURN _parts[array_length(_parts, 1)];
END
$$;


ALTER FUNCTION storage.filename(name text) OWNER TO supabase_storage_admin;

--
-- Name: foldername(text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.foldername(name text) RETURNS text[]
    LANGUAGE plpgsql IMMUTABLE
    AS $$
DECLARE
    _parts text[];
BEGIN
    -- Split on "/" to get path segments
    SELECT string_to_array(name, '/') INTO _parts;
    -- Return everything except the last segment
    RETURN _parts[1 : array_length(_parts,1) - 1];
END
$$;


ALTER FUNCTION storage.foldername(name text) OWNER TO supabase_storage_admin;

--
-- Name: get_common_prefix(text, text, text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.get_common_prefix(p_key text, p_prefix text, p_delimiter text) RETURNS text
    LANGUAGE sql IMMUTABLE
    AS $$
SELECT CASE
    WHEN p_delimiter <> ''
         AND position(p_delimiter IN substring(p_key FROM length(p_prefix) + 1)) > 0
    THEN left(
        p_key,
        length(p_prefix)
            + position(p_delimiter IN substring(p_key FROM length(p_prefix) + 1))
            + length(p_delimiter) - 1
    )
    ELSE NULL
END;
$$;


ALTER FUNCTION storage.get_common_prefix(p_key text, p_prefix text, p_delimiter text) OWNER TO supabase_storage_admin;

--
-- Name: get_size_by_bucket(text, text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.get_size_by_bucket(noncurrent_versions text DEFAULT 'include'::text, delete_markers text DEFAULT 'include'::text) RETURNS TABLE(size bigint, bucket_id text)
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'include');
    delete_markers := COALESCE(delete_markers, 'include');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'include';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'include';
    END IF;

    return query
        select sum((metadata->>'size')::bigint)::bigint as size, obj.bucket_id
        from "storage".objects as obj
        where (noncurrent_versions != 'exclude' OR obj.archived_at IS NULL)
          and (noncurrent_versions != 'only' OR obj.archived_at IS NOT NULL)
          and (delete_markers != 'exclude' OR NOT obj.is_delete_marker)
          and (delete_markers != 'only' OR obj.is_delete_marker)
        group by obj.bucket_id;
END
$$;


ALTER FUNCTION storage.get_size_by_bucket(noncurrent_versions text, delete_markers text) OWNER TO supabase_storage_admin;

--
-- Name: list_multipart_uploads_with_delimiter(text, text, text, integer, text, text, text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.list_multipart_uploads_with_delimiter(bucket_id text, prefix_param text, delimiter_param text, max_keys integer DEFAULT 100, next_key_token text DEFAULT ''::text, next_upload_token text DEFAULT ''::text, raw_prefix_param text DEFAULT NULL::text) RETURNS TABLE(key text, id text, created_at timestamp with time zone)
    LANGUAGE sql STABLE
    AS $_$
WITH candidates AS (
    SELECT
        upload.key AS object_key,
        CASE
            WHEN position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1)) > 0
            THEN left(
                upload.key,
                length(coalesce($7, $2))
                    + position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1))
                    + length($3) - 1
            )
            ELSE upload.key
        END AS result_key,
        upload.id,
        upload.created_at,
        position($3 IN substring(upload.key FROM length(coalesce($7, $2)) + 1)) > 0 AS is_common_prefix
    FROM storage.s3_multipart_uploads AS upload
    WHERE upload.bucket_id = $1
      AND upload.key COLLATE "C" LIKE $2 || '%'
), filtered AS (
    SELECT candidate.*
    FROM candidates AS candidate
    WHERE $5 = ''
       OR candidate.result_key COLLATE "C" > $5
       OR (
           candidate.result_key COLLATE "C" = $5
           AND NOT candidate.is_common_prefix
           AND $6 <> ''
           -- A completed or aborted marker repeats the remaining same-key uploads.
           AND COALESCE(
               (candidate.created_at, candidate.id COLLATE "C") > (
                   SELECT marker.created_at, marker.id COLLATE "C"
                   FROM storage.s3_multipart_uploads AS marker
                   WHERE marker.bucket_id = $1
                     AND marker.key COLLATE "C" = $5
                     AND marker.id = $6
               ),
               TRUE
           )
       )
), ranked AS (
    SELECT
        filtered.*,
        row_number() OVER (
            PARTITION BY filtered.result_key COLLATE "C"
            ORDER BY filtered.created_at, filtered.id COLLATE "C"
        ) AS prefix_rank
    FROM filtered
)
SELECT ranked.result_key, ranked.id, ranked.created_at
FROM ranked
WHERE NOT ranked.is_common_prefix OR ranked.prefix_rank = 1
ORDER BY ranked.result_key COLLATE "C", ranked.created_at, ranked.id COLLATE "C"
LIMIT $4;
$_$;


ALTER FUNCTION storage.list_multipart_uploads_with_delimiter(bucket_id text, prefix_param text, delimiter_param text, max_keys integer, next_key_token text, next_upload_token text, raw_prefix_param text) OWNER TO supabase_storage_admin;

--
-- Name: list_objects_with_delimiter(text, text, text, integer, text, text, text, text, text, timestamp with time zone, text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.list_objects_with_delimiter(_bucket_id text, prefix_param text, delimiter_param text, max_keys integer DEFAULT 100, start_after text DEFAULT ''::text, next_token text DEFAULT ''::text, sort_order text DEFAULT 'asc'::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, next_token_archived_at timestamp with time zone DEFAULT NULL::timestamp with time zone, next_token_version text DEFAULT ''::text) RETURNS TABLE(name text, id uuid, metadata jsonb, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_peek_name TEXT;
    v_current RECORD;
    v_common_prefix TEXT;

    -- Configuration
    v_is_asc BOOLEAN;
    v_prefix TEXT;
    v_start TEXT;
    v_start_relative TEXT;
    v_upper_bound TEXT;
    v_file_batch_size INT;
    v_version_filter TEXT;

    -- true when noncurrent_versions can return >1 row per name; keeps them
    -- ordered most-recent-first and lets pagination resume mid-key
    v_multi_row BOOLEAN;
    v_name_order TEXT;
    v_exact_range_predicate TEXT;
    v_strict_range_predicate TEXT;
    v_inclusive_range_predicate TEXT;

    -- Seek state for the current name. archived_at is normalized to JavaScript's
    -- millisecond precision and version breaks ties within the same millisecond.
    -- Current rows use 'infinity'; NULL means no tiebreak has been established.
    v_next_seek TEXT;
    v_next_seek_at TIMESTAMPTZ;
    v_next_seek_version TEXT;
    v_next_seek_strict BOOLEAN := false;
    v_cursor_is_folder BOOLEAN;
    v_count INT := 0;
    v_previous_seek TEXT;
    v_previous_seek_at TIMESTAMPTZ;
    v_previous_seek_version TEXT;
    v_previous_count INT;

    -- Dynamic SQL for batch query only
    v_batch_query TEXT;
    v_batch_query_strict TEXT;
    v_delete_marker_peek_query TEXT;
    v_delete_marker_peek_query_strict TEXT;

BEGIN
    -- ========================================================================
    -- INITIALIZATION
    -- ========================================================================
    v_is_asc := lower(coalesce(sort_order, 'asc')) = 'asc';
    v_prefix := coalesce(prefix_param, '');
    v_start := CASE WHEN coalesce(next_token, '') <> '' THEN next_token ELSE coalesce(start_after, '') END;
    v_file_batch_size := LEAST(GREATEST(max_keys * 2, 100), 1000);
    v_next_seek_at := NULL;
    v_next_seek_version := '';

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    v_multi_row := noncurrent_versions IN ('only', 'include');
    v_name_order := CASE WHEN v_is_asc THEN 'ASC' ELSE 'DESC' END;

    v_version_filter := '';
    IF noncurrent_versions = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NULL';
    ELSIF noncurrent_versions = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NOT NULL';
    END IF;
    IF delete_markers = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND NOT o.is_delete_marker';
    ELSIF delete_markers = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.is_delete_marker';
    END IF;

    -- Calculate upper bound for prefix filtering (bytewise, using COLLATE "C")
    IF v_prefix = '' THEN
        v_upper_bound := NULL;
    ELSE
        v_upper_bound := left(v_prefix, -1) || chr(ascii(right(v_prefix, 1)) + 1);
    END IF;

    -- Keep caller-provided cursors inside the requested prefix range.
    IF v_start <> '' AND v_upper_bound IS NOT NULL THEN
        IF v_is_asc THEN
            IF v_start COLLATE "C" < v_prefix COLLATE "C" THEN
                v_start := '';
            ELSIF v_start COLLATE "C" >= v_upper_bound COLLATE "C" THEN
                RETURN;
            END IF;
        ELSE
            IF v_start COLLATE "C" < v_prefix COLLATE "C" THEN
                RETURN;
            ELSIF v_start COLLATE "C" >= v_upper_bound COLLATE "C" THEN
                v_start := '';
            END IF;
        END IF;
    END IF;

    v_start_relative := substring(v_start FROM length(v_prefix) + 1);

    -- Direction affects only the indexed name range and its ordering. Cursor
    -- state transitions and within-key version ordering stay shared.
    IF v_is_asc THEN
        v_exact_range_predicate := 'TRUE';
        v_strict_range_predicate := 'o.name COLLATE "C" > $2';
        v_inclusive_range_predicate := 'o.name COLLATE "C" >= $2';
        IF v_upper_bound IS NOT NULL THEN
            v_exact_range_predicate := 'o.name COLLATE "C" < $3';
            v_strict_range_predicate := v_strict_range_predicate || ' AND o.name COLLATE "C" < $3';
            v_inclusive_range_predicate := v_inclusive_range_predicate || ' AND o.name COLLATE "C" < $3';
        END IF;
    ELSE
        v_exact_range_predicate := 'TRUE';
        v_strict_range_predicate := 'o.name COLLATE "C" < $2';
        v_inclusive_range_predicate := 'o.name COLLATE "C" < $2';
        IF v_prefix <> '' THEN
            v_exact_range_predicate := 'o.name COLLATE "C" >= $3';
            v_strict_range_predicate := v_strict_range_predicate || ' AND o.name COLLATE "C" >= $3';
            v_inclusive_range_predicate := v_inclusive_range_predicate || ' AND o.name COLLATE "C" >= $3';
        END IF;
    END IF;

    -- Build batch query (dynamic SQL - called infrequently, amortized over many rows)
    -- The multi-row order matches the externally serialized cursor exactly:
    -- archived_at at millisecond precision, then version as the final tiebreak.
    --
    -- When v_multi_row, the seek is a keyset tuple comparison ("name > $2 OR
    -- (name = $2 AND tiebreak)") - Postgres won't split that OR into indexable
    -- form (confirmed even with fully literal values), so as one WHERE clause
    -- it forces a full bucket scan filtered row-by-row. Splitting it into two
    -- independently-indexable branches (exact name match with the tiebreak
    -- filter, vs. strictly-past names) combined with UNION ALL lets each
    -- branch keep name as a real index condition; the outer ORDER BY/LIMIT
    -- re-merges them into the same page the single query used to produce.
    IF v_multi_row THEN
        v_batch_query := format(
            $sql$
            SELECT *
            FROM (
                (
                    SELECT o.name, o.id, o.updated_at, o.created_at,
                           o.last_accessed_at, o.metadata, o.version,
                           o.archived_at, o.is_delete_marker, o.is_versioned
                    FROM storage.objects o
                    WHERE o.bucket_id = $1
                      AND o.name COLLATE "C" = $2
                      AND %s
                      AND NOT $7::boolean
                      AND (
                          $5::timestamptz IS NULL
                          OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < $5
                          OR (
                              COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = $5
                              AND COALESCE(o.version, '') > $6
                          )
                      )
                      %s
                    ORDER BY
                        COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC,
                        COALESCE(o.version, '') ASC
                    LIMIT $4
                )
                UNION ALL
                (
                    SELECT o.name, o.id, o.updated_at, o.created_at,
                           o.last_accessed_at, o.metadata, o.version,
                           o.archived_at, o.is_delete_marker, o.is_versioned
                    FROM storage.objects o
                    WHERE o.bucket_id = $1
                      AND %s
                      %s
                    ORDER BY
                        o.name COLLATE "C" %s,
                        COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC,
                        COALESCE(o.version, '') ASC
                    LIMIT $4
                )
            ) sub
            ORDER BY
                sub.name COLLATE "C" %s,
                COALESCE(date_trunc('milliseconds', sub.archived_at), 'infinity'::timestamptz) DESC,
                COALESCE(sub.version, '') ASC
            LIMIT $4
            $sql$,
            v_exact_range_predicate,
            v_version_filter,
            v_strict_range_predicate,
            v_version_filter,
            v_name_order,
            v_name_order
        );
    ELSE
        v_batch_query := format(
            $sql$
            SELECT o.name, o.id, o.updated_at, o.created_at,
                   o.last_accessed_at, o.metadata, o.version,
                   o.archived_at, o.is_delete_marker, o.is_versioned
            FROM storage.objects o
            WHERE o.bucket_id = $1
              AND %s
              %s
            ORDER BY o.name COLLATE "C" %s, o.archived_at DESC
            LIMIT $4
            $sql$,
            v_inclusive_range_predicate,
            v_version_filter,
            v_name_order
        );

        -- Strict counterpart of the query above: used once the single-row
        -- ASC batch advance (below) has left v_next_seek pointing at the
        -- last row already emitted, so an inclusive predicate would
        -- re-match it forever. Only single-row mode ever sets strict mode,
        -- so this variant is never needed when v_multi_row.
        v_batch_query_strict := format(
            $sql$
            SELECT o.name, o.id, o.updated_at, o.created_at,
                   o.last_accessed_at, o.metadata, o.version,
                   o.archived_at, o.is_delete_marker, o.is_versioned
            FROM storage.objects o
            WHERE o.bucket_id = $1
              AND %s
              %s
            ORDER BY o.name COLLATE "C" %s, o.archived_at DESC
            LIMIT $4
            $sql$,
            v_strict_range_predicate,
            v_version_filter,
            v_name_order
        );
    END IF;

    -- The static peek predicates cannot use the partial delete-marker index
    -- once PL/pgSQL switches to a generic plan because whether
    -- is_delete_marker is required remains parameter-dependent. Reuse the
    -- already-specialized batch query with a one-row limit for this sparse
    -- filter so the plan sees a literal `o.is_delete_marker` predicate.
    IF delete_markers = 'only' THEN
        v_delete_marker_peek_query :=
            'SELECT marker_page.name FROM (' || v_batch_query || ') marker_page LIMIT 1';
        IF NOT v_multi_row THEN
            v_delete_marker_peek_query_strict :=
                'SELECT marker_page.name FROM (' || v_batch_query_strict || ') marker_page LIMIT 1';
        END IF;
    END IF;

    -- ========================================================================
    -- SEEK INITIALIZATION: Determine starting position
    -- ========================================================================
    IF v_start = '' THEN
        IF v_is_asc THEN
            v_next_seek := v_prefix;
        ELSE
            -- DESC without cursor performs one specialized initial seek so
            -- partial current-version and delete-marker indexes remain available.
            EXECUTE format(
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1%s%s ORDER BY o.name COLLATE "C" DESC LIMIT 1',
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND o.name COLLATE "C" >= $2 AND o.name COLLATE "C" < $3'
                    ELSE ''
                END,
                v_version_filter
            )
            INTO v_next_seek
            USING _bucket_id, v_prefix, v_upper_bound;

            IF v_next_seek IS NOT NULL THEN
                v_next_seek := v_next_seek || delimiter_param;
            ELSE
                RETURN;
            END IF;
        END IF;
    ELSE
        -- Folder continuation tokens retain their trailing delimiter. A
        -- delimiter-less startAfter is always a literal key boundary.
        v_cursor_is_folder := delimiter_param <> ''
            AND v_start_relative <> ''
            AND right(v_start_relative, length(delimiter_param)) = delimiter_param;

        IF v_cursor_is_folder THEN
            v_next_seek := CASE
                WHEN right(v_start, length(delimiter_param)) = delimiter_param
                    THEN v_start
                ELSE v_start || delimiter_param
            END;
            IF v_is_asc THEN
                v_next_seek := left(v_next_seek, -1)
                    || chr(ascii(right(v_next_seek, 1)) + 1);
            END IF;
            v_next_seek_strict := NOT v_is_asc;
        ELSE
            -- leaf object: when v_multi_row, stay on v_start with the
            -- caller-supplied tiebreak so a page boundary mid-key resumes
            -- that key's remaining rows instead of skipping them. Truncate
            -- to milliseconds like every other v_next_seek_at assignment -
            -- harmless today since object.ts's cursor always round-trips
            -- through JS Date first, but this shouldn't rely on that.
            IF v_multi_row THEN
                v_next_seek := v_start;
                v_next_seek_at := date_trunc('milliseconds', next_token_archived_at);
                v_next_seek_version := coalesce(next_token_version, '');
                v_next_seek_strict := coalesce(next_token, '') = '';
            ELSIF v_is_asc THEN
                v_next_seek := v_start;
                v_next_seek_strict := true;
            ELSE
                v_next_seek := v_start;
            END IF;
        END IF;
    END IF;

    -- ========================================================================
    -- MAIN LOOP: Hybrid peek-then-batch algorithm
    -- Uses STATIC SQL for peek (hot path) and DYNAMIC SQL for batch
    -- ========================================================================
    LOOP
        EXIT WHEN v_count >= max_keys;

        v_previous_seek := v_next_seek;
        v_previous_seek_at := v_next_seek_at;
        v_previous_seek_version := v_next_seek_version;
        v_previous_count := v_count;

        -- STEP 1: PEEK using STATIC SQL (plan cached, very fast)
        -- v_multi_row is branched here (rather than folded into the WHERE
        -- clause as a bound parameter) so each concrete query keeps an
        -- unconditional seek predicate - once PL/pgSQL switches to its
        -- cached generic plan (after 5 calls), a parameter-gated
        -- "(NOT v_multi_row AND name >= $x) OR (v_multi_row AND ...)"
        -- predicate stops the planner from using name as an index
        -- condition at all, degrading every subsequent peek to a full
        -- index scan filtered row-by-row instead of a bounded range scan.
        -- v_multi_row's seek predicate is a keyset tuple comparison
        -- ("name > x OR (name = x AND tiebreak)") - Postgres does not
        -- split this OR into indexable form even with fully literal
        -- values, so it falls back to a full scan filtered row-by-row.
        -- Splitting it into two independently-indexable branches (exact
        -- name match with the tiebreak filter, vs. strictly-past name)
        -- combined with UNION ALL lets each branch keep name as a real
        -- index condition; the outer ORDER BY/LIMIT picks whichever of
        -- the (at most 2) rows sorts first.
        IF delete_markers = 'only' THEN
            EXECUTE CASE WHEN v_next_seek_strict AND NOT v_multi_row
                THEN v_delete_marker_peek_query_strict
                ELSE v_delete_marker_peek_query
            END
                INTO v_peek_name
                USING _bucket_id, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix) ELSE v_prefix END,
                    1, v_next_seek_at, v_next_seek_version, v_next_seek_strict;
        ELSIF v_multi_row THEN
            IF v_is_asc THEN
                IF v_upper_bound IS NOT NULL THEN
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND o.name COLLATE "C" < v_upper_bound
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" > v_next_seek AND o.name COLLATE "C" < v_upper_bound
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" ASC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" > v_next_seek
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" ASC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSE
                IF v_upper_bound IS NOT NULL THEN
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND o.name COLLATE "C" >= v_prefix
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" < v_next_seek AND o.name COLLATE "C" >= v_prefix
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" DESC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" DESC LIMIT 1;
                ELSE
                    SELECT sub.name INTO v_peek_name FROM (
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" = v_next_seek
                           AND NOT v_next_seek_strict
                           AND (v_next_seek_at IS NULL
                                OR COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) < v_next_seek_at
                                OR (COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) = v_next_seek_at
                                    AND COALESCE(o.version, '') > v_next_seek_version))
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY COALESCE(date_trunc('milliseconds', o.archived_at), 'infinity'::timestamptz) DESC, COALESCE(o.version, '') ASC LIMIT 1)
                        UNION ALL
                        (SELECT o.name FROM storage.objects o
                         WHERE o.bucket_id = _bucket_id AND o.name COLLATE "C" < v_next_seek
                           AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                           AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                           AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                           AND (delete_markers != 'only' OR o.is_delete_marker)
                         ORDER BY o.name COLLATE "C" DESC LIMIT 1)
                    ) sub ORDER BY sub.name COLLATE "C" DESC LIMIT 1;
                END IF;
            END IF;
        ELSE
            -- Single-row mode is always noncurrent_versions='exclude'. Keep
            -- this predicate literal so generic plans use the current index.
            IF v_is_asc THEN
                IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" > v_next_seek
                      AND o.name COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSIF v_next_seek_strict THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" > v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSIF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" >= v_next_seek
                      AND o.name COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" >= v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSE
                IF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" < v_next_seek
                      AND o.name COLLATE "C" >= v_prefix
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" DESC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = _bucket_id
                      AND o.name COLLATE "C" < v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                      AND (delete_markers != 'only' OR o.is_delete_marker)
                    ORDER BY o.name COLLATE "C" DESC LIMIT 1;
                END IF;
            END IF;
        END IF;

        EXIT WHEN v_peek_name IS NULL;

        -- STEP 2: Check if this is a FOLDER or FILE
        v_common_prefix := storage.get_common_prefix(v_peek_name, v_prefix, delimiter_param);

        IF v_common_prefix IS NOT NULL THEN
            -- FOLDER: Emit and skip to next folder (no heap access needed)
            name := v_common_prefix;
            id := NULL;
            updated_at := NULL;
            created_at := NULL;
            last_accessed_at := NULL;
            metadata := NULL;
            version := NULL;
            archived_at := NULL;
            is_delete_marker := NULL;
            is_versioned := NULL;
            RETURN NEXT;
            v_count := v_count + 1;

            -- Advance seek past the folder range
            IF v_is_asc THEN
                v_next_seek := left(v_common_prefix, -1)
                    || chr(ascii(right(v_common_prefix, 1)) + 1);
            ELSE
                v_next_seek := v_common_prefix;
            END IF;
            v_next_seek_at := NULL;
            v_next_seek_version := '';
            v_next_seek_strict := NOT v_is_asc;
        ELSE
            -- FILE: Batch fetch using DYNAMIC SQL (overhead amortized over many rows)
            -- For ASC: upper_bound is the exclusive upper limit (< condition)
            -- For DESC: prefix is the inclusive lower limit (>= condition)
            FOR v_current IN EXECUTE CASE WHEN v_next_seek_strict AND NOT v_multi_row THEN v_batch_query_strict ELSE v_batch_query END
                USING _bucket_id, v_next_seek,
                CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix) ELSE v_prefix END, v_file_batch_size, v_next_seek_at, v_next_seek_version,
                v_next_seek_strict
            LOOP
                v_common_prefix := storage.get_common_prefix(v_current.name, v_prefix, delimiter_param);

                IF v_common_prefix IS NOT NULL THEN
                    -- Hit a folder: exit batch, let peek handle it. Reset
                    -- strict mode too it may have been set by an earlier
                    -- row in this same batch (see the single-row ASC advance
                    -- below), and v_next_seek here is the folder-triggering
                    -- row's own name, which the next peek must find inclusively.
                    v_next_seek := CASE
                        WHEN v_is_asc THEN v_current.name
                        ELSE v_current.name || delimiter_param
                    END;
                    v_next_seek_at := NULL;
                    v_next_seek_version := '';
                    v_next_seek_strict := false;
                    EXIT;
                END IF;

                -- Emit file
                name := v_current.name;
                id := v_current.id;
                updated_at := v_current.updated_at;
                created_at := v_current.created_at;
                last_accessed_at := v_current.last_accessed_at;
                metadata := v_current.metadata;
                version := v_current.version;
                archived_at := v_current.archived_at;
                is_delete_marker := v_current.is_delete_marker;
                is_versioned := v_current.is_versioned;
                RETURN NEXT;
                v_count := v_count + 1;

                -- when v_multi_row, stay on this name and record its
                -- archived_at as the new tiebreak so remaining rows for the
                -- same key are picked up before moving to the next name
                IF v_multi_row THEN
                    v_next_seek := v_current.name;
                    v_next_seek_at := COALESCE(date_trunc('milliseconds', v_current.archived_at), 'infinity'::timestamptz);
                    v_next_seek_version := COALESCE(v_current.version, '');
                    v_next_seek_strict := false;
                ELSIF v_is_asc THEN
                    -- Appending the delimiter as a fake lexical successor
                    -- would skip a real key like `name || '!'` (or any
                    -- character sorting below the delimiter), which sorts
                    -- between `name` and `name || delimiter`. Track the real
                    -- name and mark the next comparison strict instead.
                    v_next_seek := v_current.name;
                    v_next_seek_strict := true;
                ELSE
                    v_next_seek := v_current.name;
                END IF;

                EXIT WHEN v_count >= max_keys;
            END LOOP;
        END IF;

        IF v_count = v_previous_count
           AND v_next_seek IS NOT DISTINCT FROM v_previous_seek
           AND v_next_seek_at IS NOT DISTINCT FROM v_previous_seek_at
           AND v_next_seek_version IS NOT DISTINCT FROM v_previous_seek_version THEN
            RAISE EXCEPTION 'storage.list_objects_with_delimiter made no progress at seek (%, %, %)',
                v_next_seek, v_next_seek_at, v_next_seek_version;
        END IF;
    END LOOP;
END;
$_$;


ALTER FUNCTION storage.list_objects_with_delimiter(_bucket_id text, prefix_param text, delimiter_param text, max_keys integer, start_after text, next_token text, sort_order text, noncurrent_versions text, delete_markers text, next_token_archived_at timestamp with time zone, next_token_version text) OWNER TO supabase_storage_admin;

--
-- Name: operation(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.operation() RETURNS text
    LANGUAGE plpgsql STABLE
    AS $$
BEGIN
    RETURN current_setting('storage.operation', true);
END;
$$;


ALTER FUNCTION storage.operation() OWNER TO supabase_storage_admin;

--
-- Name: protect_active_lifecycle_states(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.protect_active_lifecycle_states() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM storage.bucket_lifecycle_states
        WHERE bucket_id = OLD.id
          AND NOT (
              continuation IS NULL
              OR (continuation @> '{"continuationVersion": 1}' AND continuation #> '{batch,inFlight}' IS NULL)
          )
    ) THEN
        RAISE EXCEPTION 'update or delete on table "buckets" violates foreign key constraint "bucket_lifecycle_states_bucket_id_fkey" on table "bucket_lifecycle_states"'
            USING ERRCODE = 'foreign_key_violation',
                  DETAIL = format('Key (id)=(%s) is still referenced from table "bucket_lifecycle_states".', OLD.id),
                  SCHEMA = 'storage',
                  TABLE = 'bucket_lifecycle_states',
                  CONSTRAINT = 'bucket_lifecycle_states_bucket_id_fkey';
    END IF;
    RETURN OLD;
END;
$$;


ALTER FUNCTION storage.protect_active_lifecycle_states() OWNER TO supabase_storage_admin;

--
-- Name: protect_bucket_control_columns(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.protect_bucket_control_columns() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog'
    AS $$
DECLARE
  configuration_changed boolean;
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.lifecycle_configuration IS NOT NULL
       OR NEW.lifecycle_configuration_generation IS NOT NULL THEN
      IF NOT pg_has_role(current_user, TG_ARGV[0], 'MEMBER') THEN
        RAISE EXCEPTION 'only members of the configured storage service role may insert lifecycle policy state'
          USING ERRCODE = '42501',
                HINT = format(
                  'Insert with both lifecycle columns NULL and configure lifecycle through the Storage API afterward, or insert as a member of %I.',
                  TG_ARGV[0]
                );
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  configuration_changed =
    OLD.lifecycle_configuration IS DISTINCT FROM NEW.lifecycle_configuration
    OR OLD.lifecycle_configuration_generation IS DISTINCT FROM NEW.lifecycle_configuration_generation;

  IF NOT configuration_changed THEN
    RETURN NEW;
  END IF;

  IF NEW.type IS DISTINCT FROM 'STANDARD' THEN
    RAISE EXCEPTION 'bucket versioning and lifecycle controls require a Standard bucket'
      USING ERRCODE = '0A000';
  END IF;

  IF NEW.lifecycle_configuration IS NULL
     AND NEW.lifecycle_configuration_generation IS NULL THEN
    RETURN NEW;
  END IF;

  IF NEW.lifecycle_configuration IS NULL
     OR NEW.lifecycle_configuration_generation IS NULL
     OR OLD.lifecycle_configuration IS NOT DISTINCT FROM NEW.lifecycle_configuration
     OR OLD.lifecycle_configuration_generation IS NOT DISTINCT FROM NEW.lifecycle_configuration_generation THEN
    RAISE EXCEPTION 'a changed lifecycle policy requires a new non-null generation'
      USING ERRCODE = '22023';
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION storage.protect_bucket_control_columns() OWNER TO supabase_storage_admin;

--
-- Name: protect_delete(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.protect_delete() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    -- Check if storage.allow_delete_query is set to 'true'
    IF COALESCE(current_setting('storage.allow_delete_query', true), 'false') != 'true' THEN
        RAISE EXCEPTION 'Direct deletion from storage tables is not allowed. Use the Storage API instead.'
            USING HINT = 'This prevents accidental data loss from orphaned objects.',
                  ERRCODE = '42501';
    END IF;
    RETURN NULL;
END;
$$;


ALTER FUNCTION storage.protect_delete() OWNER TO supabase_storage_admin;

--
-- Name: reconcile_lifecycle_state(text, boolean); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
DECLARE
    bucket storage.buckets%ROWTYPE;
    active boolean;
    idle boolean;
    state_generation uuid;
BEGIN
    SELECT * INTO bucket FROM storage.buckets WHERE id = target_bucket_id FOR NO KEY UPDATE;
    IF NOT FOUND THEN
        RETURN;
    END IF;

    SELECT continuation IS NULL OR (
               continuation @> '{"continuationVersion": 1}'
               AND continuation #> '{batch,inFlight}' IS NULL
           ), generation
    INTO idle, state_generation
    FROM storage.bucket_lifecycle_states
    WHERE bucket_id = target_bucket_id
    FOR UPDATE;

    IF bucket.lifecycle_configuration IS NULL THEN
        DELETE FROM storage.bucket_lifecycle_states
        WHERE bucket_id = target_bucket_id
          AND idle IS TRUE;

        UPDATE storage.bucket_lifecycle_states
        SET next_run_at = clock_timestamp(), updated_at = clock_timestamp()
        WHERE bucket_id = target_bucket_id
          AND idle IS NOT TRUE;
        RETURN;
    END IF;

    active := bucket.versioning_status <> 'DISABLED'
        AND bucket.lifecycle_configuration @> '{"rules":[{"status":"Enabled"}]}'::jsonb;

    -- The state row records the generation it was reconciled with so callers need not detect
    -- policy changes. Rows without a recorded generation keep their work.
    policy_changed := policy_changed OR (
        state_generation IS NOT NULL AND state_generation <> bucket.lifecycle_configuration_generation
    );

    INSERT INTO storage.bucket_lifecycle_states AS state (bucket_id, generation, next_run_at)
    VALUES (bucket.id, bucket.lifecycle_configuration_generation, CASE WHEN active THEN clock_timestamp() END)
    ON CONFLICT (bucket_id) DO UPDATE
    SET next_run_at = CASE
            WHEN policy_changed THEN
                CASE WHEN active OR idle IS NOT TRUE THEN clock_timestamp() END
            ELSE EXCLUDED.next_run_at
        END,
        generation = EXCLUDED.generation,
        claim_id = CASE WHEN policy_changed AND idle IS TRUE
                        THEN NULL ELSE state.claim_id END,
        claim_until = CASE WHEN policy_changed AND idle IS TRUE
                           THEN NULL ELSE state.claim_until END,
        continuation = CASE WHEN policy_changed AND idle IS TRUE
                            THEN NULL ELSE state.continuation END,
        failure_count = CASE WHEN policy_changed AND idle IS TRUE
                             THEN 0 ELSE state.failure_count END,
        last_error = CASE WHEN policy_changed AND idle IS TRUE
                          THEN NULL ELSE state.last_error END,
        updated_at = clock_timestamp()
    WHERE policy_changed OR (state.next_run_at IS NULL AND EXCLUDED.next_run_at IS NOT NULL);
END;
$$;


ALTER FUNCTION storage.reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean) OWNER TO supabase_storage_admin;

--
-- Name: search(text, text, integer, integer, integer, text, text, text, text, text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.search(prefix text, bucketname text, limits integer DEFAULT 100, levels integer DEFAULT 1, offsets integer DEFAULT 0, search text DEFAULT ''::text, sortcolumn text DEFAULT 'name'::text, sortorder text DEFAULT 'asc'::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text) RETURNS TABLE(name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_peek_name TEXT;
    v_current RECORD;
    v_common_prefix TEXT;
    v_delimiter CONSTANT TEXT := '/';

    -- Configuration
    v_limit INT;
    v_prefix TEXT;
    v_prefix_lower TEXT;
    v_prefix_len INT;
    v_prefix_start INT;
    v_combined_levels INT;
    v_is_asc BOOLEAN;
    v_order_by TEXT;
    v_sort_order TEXT;
    v_upper_bound TEXT;
    v_file_batch_size INT;
    v_version_filter TEXT;
    v_multi_row BOOLEAN;

    -- Dynamic SQL for batch query only
    v_batch_query TEXT;
    v_delete_marker_peek_query TEXT;
    v_delete_marker_peek_query_strict TEXT;

    -- Seek state
    v_next_seek TEXT;
    v_next_seek_at TIMESTAMPTZ;
    v_next_seek_version TEXT;
    v_next_seek_strict BOOLEAN := false;
    v_count INT := 0;
    v_skipped INT := 0;
    v_previous_seek TEXT;
    v_previous_seek_at TIMESTAMPTZ;
    v_previous_seek_version TEXT;
    v_previous_count INT;
    v_previous_skipped INT;
BEGIN
    -- ========================================================================
    -- INITIALIZATION
    -- ========================================================================
    v_limit := LEAST(coalesce(limits, 100), 1500);
    v_prefix := coalesce(prefix, '') || coalesce(search, '');
    v_prefix_lower := lower(v_prefix);
    v_prefix_len := length(coalesce(prefix, ''));
    v_prefix_start := coalesce(array_length(string_to_array(coalesce(prefix, ''), v_delimiter), 1), 1);
    v_combined_levels := coalesce(array_length(string_to_array(v_prefix, v_delimiter), 1), 1);
    v_is_asc := lower(coalesce(sortorder, 'asc')) = 'asc';
    v_file_batch_size := LEAST(GREATEST(v_limit * 2, 100), 1000);
    v_next_seek_at := NULL;
    v_next_seek_version := '';

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    v_multi_row := noncurrent_versions IN ('only', 'include');

    v_version_filter := '';
    IF noncurrent_versions = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NULL';
    ELSIF noncurrent_versions = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.archived_at IS NOT NULL';
    END IF;
    IF delete_markers = 'exclude' THEN
        v_version_filter := v_version_filter || ' AND NOT o.is_delete_marker';
    ELSIF delete_markers = 'only' THEN
        v_version_filter := v_version_filter || ' AND o.is_delete_marker';
    END IF;

    -- Validate sort column
    CASE lower(coalesce(sortcolumn, 'name'))
        WHEN 'name' THEN v_order_by := 'name';
        WHEN 'updated_at' THEN v_order_by := 'updated_at';
        WHEN 'created_at' THEN v_order_by := 'created_at';
        WHEN 'last_accessed_at' THEN v_order_by := 'last_accessed_at';
        ELSE v_order_by := 'name';
    END CASE;

    v_sort_order := CASE WHEN v_is_asc THEN 'asc' ELSE 'desc' END;

    -- ========================================================================
    -- NON-NAME SORTING: Use path_tokens approach
    -- ========================================================================
    IF v_order_by != 'name' THEN
        RETURN QUERY EXECUTE format(
            $sql$
            WITH folders AS (
                SELECT array_to_string(path_tokens[$1:$2], '/') AS folder
                FROM storage.objects
                WHERE objects.name ILIKE $3 || '%%'
                  AND bucket_id = $4
                  AND array_length(objects.path_tokens, 1) <> $2
                  AND ($7 != 'exclude' OR objects.archived_at IS NULL)
                  AND ($7 != 'only' OR objects.archived_at IS NOT NULL)
                  AND ($8 != 'exclude' OR NOT objects.is_delete_marker)
                  AND ($8 != 'only' OR objects.is_delete_marker)
                GROUP BY folder
                ORDER BY folder %s
            )
            (SELECT folder AS "name",
                   NULL::uuid AS id,
                   NULL::timestamptz AS updated_at,
                   NULL::timestamptz AS created_at,
                   NULL::timestamptz AS last_accessed_at,
                   NULL::jsonb AS metadata,
                   NULL::text AS version,
                   NULL::timestamptz AS archived_at,
                   NULL::boolean AS is_delete_marker,
                   NULL::boolean AS is_versioned FROM folders)
            UNION ALL
            (SELECT array_to_string(path_tokens[$1:$2], '/') AS "name",
                   id, updated_at, created_at, last_accessed_at, metadata,
                   version, archived_at, is_delete_marker, is_versioned
             FROM storage.objects
             WHERE objects.name ILIKE $3 || '%%'
               AND bucket_id = $4
               AND array_length(objects.path_tokens, 1) = $2
               AND ($7 != 'exclude' OR objects.archived_at IS NULL)
               AND ($7 != 'only' OR objects.archived_at IS NOT NULL)
               AND ($8 != 'exclude' OR NOT objects.is_delete_marker)
               AND ($8 != 'only' OR objects.is_delete_marker)
             -- name, then version, as tiebreaks so two versions of the same
             -- key tying on the sort column still sort deterministically
             ORDER BY %I %s, name COLLATE "C" %s, COALESCE(version, '') %s)
            LIMIT $5 OFFSET $6
            $sql$, v_sort_order, v_order_by, v_sort_order, v_sort_order, v_sort_order
        ) USING v_prefix_start, v_combined_levels, v_prefix, bucketname, v_limit, offsets, noncurrent_versions, delete_markers;
        RETURN;
    END IF;

    -- ========================================================================
    -- NAME SORTING: Hybrid skip-scan with batch optimization
    -- ========================================================================

    -- Calculate upper bound for prefix filtering
    IF v_prefix_lower = '' THEN
        v_upper_bound := NULL;
    ELSIF right(v_prefix_lower, 1) = v_delimiter THEN
        v_upper_bound := left(v_prefix_lower, -1) || chr(ascii(v_delimiter) + 1);
    ELSE
        v_upper_bound := left(v_prefix_lower, -1) || chr(ascii(right(v_prefix_lower, 1)) + 1);
    END IF;

    -- Build a resume-safe batch query. The exact-name branch returns remaining
    -- versions after the current (archived_at, version) boundary; the strict
    -- name branch returns subsequent keys. UNION ALL keeps both predicates
    -- independently indexable.
    IF v_is_asc THEN
        IF v_upper_bound IS NOT NULL THEN
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" > $2 AND lower(o.name) COLLATE "C" < $3' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" ASC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        ELSE
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" > $2' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" ASC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        END IF;
    ELSE
        IF v_upper_bound IS NOT NULL THEN
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" < $2 AND lower(o.name) COLLATE "C" >= $3' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" DESC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        ELSE
            v_batch_query := 'SELECT * FROM (' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" = $2 AND ($5::timestamptz IS NULL OR COALESCE(o.archived_at, ''infinity''::timestamptz) < $5 OR (COALESCE(o.archived_at, ''infinity''::timestamptz) = $5 AND COALESCE(o.version, '''') > $6))' ||
                v_version_filter || ' ORDER BY COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4) UNION ALL ' ||
                '(SELECT o.name, o.id, o.updated_at, o.created_at, o.last_accessed_at, o.metadata, o.version, o.archived_at, o.is_delete_marker, o.is_versioned FROM storage.objects o ' ||
                'WHERE o.bucket_id = $1 AND lower(o.name) COLLATE "C" < $2' || v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC, COALESCE(o.archived_at, ''infinity''::timestamptz) DESC, COALESCE(o.version, '''') ASC LIMIT $4)' ||
                ') sub ORDER BY lower(sub.name) COLLATE "C" DESC, COALESCE(sub.archived_at, ''infinity''::timestamptz) DESC, COALESCE(sub.version, '''') ASC LIMIT $4';
        END IF;
    END IF;

    -- Keep the delete-marker predicate literal so the cached generic
    -- plan can use idx_objects_delete_markers during the main-loop peek.
    IF delete_markers = 'only' THEN
        IF v_multi_row THEN
            v_delete_marker_peek_query :=
                'SELECT marker_page.name FROM (' || v_batch_query || ') marker_page LIMIT 1';
        ELSIF v_is_asc THEN
            -- Two separate literal query strings, not one gated by a bound
            -- boolean: folding "$n AND op1 OR NOT $n AND op2" into a single
            -- query defeats the generic plan's ability to push either
            -- comparison into the index. Branching in PL/pgSQL control flow
            -- instead keeps each query's index condition intact.
            v_delete_marker_peek_query :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" >= $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" < $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1';
            -- Strict variant: used once the single-row ASC batch advance
            -- (below) has left v_next_seek pointing at the last row already
            -- emitted, so a plain >= would re-match it forever.
            v_delete_marker_peek_query_strict :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" > $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" < $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1';
        ELSE
            v_delete_marker_peek_query :=
                'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1 ' ||
                'AND lower(o.name) COLLATE "C" < $2' ||
                CASE WHEN v_upper_bound IS NOT NULL
                    THEN ' AND lower(o.name) COLLATE "C" >= $3'
                    ELSE ''
                END ||
                v_version_filter ||
                ' ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1';
        END IF;
    END IF;

    -- Initialize seek position
    IF v_is_asc THEN
        v_next_seek := v_prefix_lower;
    ELSE
        -- DESC performs one specialized initial seek so partial current-version
        -- and delete-marker indexes remain available.
        EXECUTE format(
            'SELECT o.name FROM storage.objects o WHERE o.bucket_id = $1%s%s ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1',
            CASE WHEN v_upper_bound IS NOT NULL
                THEN ' AND lower(o.name) COLLATE "C" >= $2 AND lower(o.name) COLLATE "C" < $3'
                ELSE ''
            END,
            v_version_filter
        )
        INTO v_peek_name
        USING bucketname, v_prefix_lower, v_upper_bound;

        IF v_peek_name IS NOT NULL THEN
            v_next_seek := lower(v_peek_name) || v_delimiter;
        ELSE
            RETURN;
        END IF;
    END IF;

    -- ========================================================================
    -- MAIN LOOP: Hybrid peek-then-batch algorithm
    -- Uses STATIC SQL for peek (hot path) and DYNAMIC SQL for batch and
    -- the delete-marker-only path
    -- ========================================================================
    LOOP
        EXIT WHEN v_count >= v_limit;

        v_previous_seek := v_next_seek;
        v_previous_seek_at := v_next_seek_at;
        v_previous_seek_version := v_next_seek_version;
        v_previous_count := v_count;
        v_previous_skipped := v_skipped;

        -- STEP 1: PEEK
        v_peek_name := NULL;
        IF delete_markers = 'only' THEN
            EXECUTE CASE WHEN v_next_seek_strict
                THEN v_delete_marker_peek_query_strict
                ELSE v_delete_marker_peek_query
            END
                INTO v_peek_name
                USING bucketname, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix_lower) ELSE v_prefix_lower END,
                    1, v_next_seek_at, v_next_seek_version;
        ELSIF v_multi_row AND v_next_seek_at IS NOT NULL THEN
            SELECT o.name INTO v_peek_name
            FROM storage.objects o
            WHERE o.bucket_id = bucketname
              AND lower(o.name) COLLATE "C" = v_next_seek
              AND (COALESCE(o.archived_at, 'infinity'::timestamptz) < v_next_seek_at
                   OR (COALESCE(o.archived_at, 'infinity'::timestamptz) = v_next_seek_at
                       AND COALESCE(o.version, '') > v_next_seek_version))
              AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
              AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
              AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
              AND (delete_markers != 'only' OR o.is_delete_marker)
            ORDER BY COALESCE(o.archived_at, 'infinity'::timestamptz) DESC,
                     COALESCE(o.version, '') ASC
            LIMIT 1;

            -- The current key is exhausted. Clear its version boundary and
            -- make the following ASC name peek strict. Appending '/' is not a
            -- valid lexical successor because keys ending in characters such
            -- as '!' sort between the exhausted name and name || '/'.
            IF v_peek_name IS NULL THEN
                IF v_is_asc THEN
                    v_next_seek_strict := true;
                END IF;
                v_next_seek_at := NULL;
                v_next_seek_version := '';
            END IF;
        END IF;

        -- Single-row mode is always noncurrent_versions='exclude'. Keep the
        -- current-row predicate literal so generic plans use the current index.
        IF delete_markers != 'only' AND v_peek_name IS NULL AND NOT v_multi_row THEN
            IF v_is_asc THEN
                IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSIF v_next_seek_strict THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSIF v_upper_bound IS NOT NULL THEN
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                ELSE
                    SELECT o.name INTO v_peek_name FROM storage.objects o
                    WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek
                      AND o.archived_at IS NULL
                      AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                    ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
                END IF;
            ELSIF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek AND lower(o.name) COLLATE "C" >= v_prefix_lower
                  AND o.archived_at IS NULL
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek
                  AND o.archived_at IS NULL
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            END IF;
        ELSIF delete_markers != 'only' AND v_peek_name IS NULL AND v_is_asc THEN
            IF v_next_seek_strict AND v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSIF v_next_seek_strict THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" > v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSIF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek AND lower(o.name) COLLATE "C" < v_upper_bound
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" >= v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" ASC LIMIT 1;
            END IF;
        ELSIF delete_markers != 'only' AND v_peek_name IS NULL THEN
            IF v_upper_bound IS NOT NULL THEN
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek AND lower(o.name) COLLATE "C" >= v_prefix_lower
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            ELSE
                SELECT o.name INTO v_peek_name FROM storage.objects o
                WHERE o.bucket_id = bucketname AND lower(o.name) COLLATE "C" < v_next_seek
                  AND (noncurrent_versions != 'exclude' OR o.archived_at IS NULL)
                  AND (noncurrent_versions != 'only' OR o.archived_at IS NOT NULL)
                  AND (delete_markers != 'exclude' OR NOT o.is_delete_marker)
                  AND (delete_markers != 'only' OR o.is_delete_marker)
                ORDER BY lower(o.name) COLLATE "C" DESC LIMIT 1;
            END IF;
        END IF;

        EXIT WHEN v_peek_name IS NULL;

        -- If the peek landed on a different key than we were tracking, any
        -- version boundary belongs to the OLD key and must not leak into the
        -- new one - e.g. the deleteMarkers='only' peek doesn't know or care
        -- whether it's continuing the same key or jumping to a new one, so
        -- it never clears these itself.
        IF lower(v_peek_name) IS DISTINCT FROM v_next_seek THEN
            v_next_seek_at := NULL;
            v_next_seek_version := '';
        END IF;

        -- The peek is authoritative for the next key to process. This is
        -- especially important after exhausting a multi-version key: the
        -- version boundary has been cleared, so executing the batch against
        -- a stale v_next_seek would replay every version of that old key.
        v_next_seek := lower(v_peek_name);
        v_next_seek_strict := false;

        -- STEP 2: Check if this is a FOLDER or FILE
        v_common_prefix := storage.get_common_prefix(lower(v_peek_name), v_prefix_lower, v_delimiter);

        IF v_common_prefix IS NOT NULL THEN
            -- FOLDER: Handle offset, emit if needed, skip to next folder
            IF v_skipped < offsets THEN
                v_skipped := v_skipped + 1;
            ELSE
                name := substring(rtrim(storage.get_common_prefix(v_peek_name, v_prefix, v_delimiter), v_delimiter) from v_prefix_len + 1);
                id := NULL;
                updated_at := NULL;
                created_at := NULL;
                last_accessed_at := NULL;
                metadata := NULL;
                version := NULL;
                archived_at := NULL;
                is_delete_marker := NULL;
                is_versioned := NULL;
                RETURN NEXT;
                v_count := v_count + 1;
            END IF;

            -- Advance seek past the folder range
            IF v_is_asc THEN
                v_next_seek := lower(left(v_common_prefix, -1)) || chr(ascii(v_delimiter) + 1);
            ELSE
                v_next_seek := lower(v_common_prefix);
            END IF;
            v_next_seek_at := NULL;
            v_next_seek_version := '';
        ELSE
            -- FILE: Batch fetch using DYNAMIC SQL (overhead amortized over many rows)
            -- For ASC: upper_bound is the exclusive upper limit (< condition)
            -- For DESC: prefix_lower is the inclusive lower limit (>= condition)
            FOR v_current IN EXECUTE v_batch_query
                USING bucketname, v_next_seek,
                    CASE WHEN v_is_asc THEN COALESCE(v_upper_bound, v_prefix_lower) ELSE v_prefix_lower END, v_file_batch_size,
                    v_next_seek_at, v_next_seek_version
            LOOP
                v_common_prefix := storage.get_common_prefix(lower(v_current.name), v_prefix_lower, v_delimiter);

                IF v_common_prefix IS NOT NULL THEN
                    -- Hit a folder: exit batch, let peek handle it. Reset
                    -- strict mode too - it may have been set by an earlier
                    -- row in this same batch (see the single-row ASC advance
                    -- below), and v_next_seek here is the folder-triggering
                    -- row's own name, which the next peek must find inclusively.
                    v_next_seek := CASE
                        WHEN v_is_asc THEN lower(v_current.name)
                        ELSE lower(v_current.name) || v_delimiter
                    END;
                    v_next_seek_at := NULL;
                    v_next_seek_version := '';
                    v_next_seek_strict := false;
                    EXIT;
                END IF;

                -- Handle offset skipping
                IF v_skipped < offsets THEN
                    v_skipped := v_skipped + 1;
                ELSE
                    -- Emit file
                    name := substring(v_current.name from v_prefix_len + 1);
                    id := v_current.id;
                    updated_at := v_current.updated_at;
                    created_at := v_current.created_at;
                    last_accessed_at := v_current.last_accessed_at;
                    metadata := v_current.metadata;
                    version := v_current.version;
                    archived_at := v_current.archived_at;
                    is_delete_marker := v_current.is_delete_marker;
                    is_versioned := v_current.is_versioned;
                    RETURN NEXT;
                    v_count := v_count + 1;
                END IF;

                -- Multi-row mode must remain on this key until all of its
                -- versions have crossed the internal batch boundary.
                IF v_multi_row THEN
                    v_next_seek := lower(v_current.name);
                    v_next_seek_at := COALESCE(v_current.archived_at, 'infinity'::timestamptz);
                    v_next_seek_version := COALESCE(v_current.version, '');
                ELSIF v_is_asc THEN
                    -- Appending the delimiter as a fake lexical successor would
                    -- skip a real key like `name || '!'` (or any character
                    -- sorting below the delimiter), which sorts between `name`
                    -- and `name || delimiter`. Track the real name and mark the
                    -- next comparison strict instead - same fix as the
                    -- exhausted-key case above.
                    v_next_seek := lower(v_current.name);
                    v_next_seek_strict := true;
                ELSE
                    v_next_seek := lower(v_current.name);
                END IF;

                EXIT WHEN v_count >= v_limit;
            END LOOP;
        END IF;

        IF v_count = v_previous_count
           AND v_skipped = v_previous_skipped
           AND v_next_seek IS NOT DISTINCT FROM v_previous_seek
           AND v_next_seek_at IS NOT DISTINCT FROM v_previous_seek_at
           AND v_next_seek_version IS NOT DISTINCT FROM v_previous_seek_version THEN
            RAISE EXCEPTION 'storage.search made no progress at seek (%, %, %)',
                v_next_seek, v_next_seek_at, v_next_seek_version;
        END IF;
    END LOOP;
END;
$_$;


ALTER FUNCTION storage.search(prefix text, bucketname text, limits integer, levels integer, offsets integer, search text, sortcolumn text, sortorder text, noncurrent_versions text, delete_markers text) OWNER TO supabase_storage_admin;

--
-- Name: search_by_timestamp(text, text, integer, integer, text, text, text, text, text, text, text); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.search_by_timestamp(p_prefix text, p_bucket_id text, p_limit integer, p_level integer, p_start_after text, p_sort_order text, p_sort_column text, p_sort_column_after text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, p_start_after_version text DEFAULT ''::text) RETURNS TABLE(key text, name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $_$
DECLARE
    v_cursor_op text;
    v_query text;
    v_prefix text;
    v_prefix_pattern text;
    v_sort_order text;
    v_sort_column text;
    v_version_tiebreak text;
BEGIN
    v_prefix := coalesce(p_prefix, '');
    -- Keep the raw prefix for common-prefix calculations and escape only LIKE metacharacters.
    v_prefix_pattern := replace(v_prefix, chr(92), chr(92) || chr(92));
    v_prefix_pattern := replace(v_prefix_pattern, '%', chr(92) || '%');
    v_prefix_pattern := replace(v_prefix_pattern, '_', chr(92) || '_');

    -- COALESCE first: NULL NOT IN (...) evaluates to NULL (not TRUE), so a
    -- bare NOT IN check silently leaves an explicit NULL argument unreset.
    noncurrent_versions := COALESCE(noncurrent_versions, 'exclude');
    delete_markers := COALESCE(delete_markers, 'exclude');
    IF noncurrent_versions NOT IN ('exclude', 'only', 'include') THEN
        noncurrent_versions := 'exclude';
    END IF;
    IF delete_markers NOT IN ('exclude', 'only', 'include') THEN
        delete_markers := 'exclude';
    END IF;

    -- $9 is only populated in multi-row mode; it's always '' otherwise, so
    -- only use each row's real version as a tiebreak in multi-row mode.
    v_version_tiebreak := CASE WHEN noncurrent_versions IN ('only', 'include') THEN 'COALESCE(version, '''')' ELSE '''''' END;

    -- Defense-in-depth: this function is independently reachable and must
    -- not trust p_sort_order/p_sort_column to already be validated by a
    -- caller. Normalize to the same strict allow-list storage.search_v2
    -- uses before interpolating anything into dynamic SQL below.
    v_sort_order := lower(coalesce(p_sort_order, 'asc'));
    IF v_sort_order NOT IN ('asc', 'desc') THEN
        v_sort_order := 'asc';
    END IF;

    v_sort_column := lower(coalesce(p_sort_column, 'updated_at'));
    IF v_sort_column NOT IN ('updated_at', 'created_at') THEN
        v_sort_column := 'updated_at';
    END IF;

    IF v_sort_order = 'asc' THEN
        v_cursor_op := '>';
    ELSE
        v_cursor_op := '<';
    END IF;

    v_query := format($sql$
        WITH raw_objects AS (
            SELECT
                o.name AS obj_name,
                o.id AS obj_id,
                o.updated_at AS obj_updated_at,
                o.created_at AS obj_created_at,
                o.last_accessed_at AS obj_last_accessed_at,
                o.metadata AS obj_metadata,
                o.version AS obj_version,
                o.archived_at AS obj_archived_at,
                o.is_delete_marker AS obj_is_delete_marker,
                o.is_versioned AS obj_is_versioned,
                storage.get_common_prefix(o.name, $1, '/') AS common_prefix
            FROM storage.objects o
            WHERE o.bucket_id = $2
              AND o.name COLLATE "C" LIKE $10 || '%%'
              AND ($7 != 'exclude' OR o.archived_at IS NULL)
              AND ($7 != 'only' OR o.archived_at IS NOT NULL)
              AND ($8 != 'exclude' OR NOT o.is_delete_marker)
              AND ($8 != 'only' OR o.is_delete_marker)
        ),
        -- Aggregate common prefixes (folders)
        -- Both created_at and updated_at use MIN(obj_created_at) to match the old prefixes table behavior
        aggregated_prefixes AS (
            SELECT
                common_prefix AS name,
                NULL::uuid AS id,
                MIN(obj_created_at) AS updated_at,
                MIN(obj_created_at) AS created_at,
                NULL::timestamptz AS last_accessed_at,
                NULL::jsonb AS metadata,
                NULL::text AS version,
                NULL::timestamptz AS archived_at,
                NULL::boolean AS is_delete_marker,
                NULL::boolean AS is_versioned,
                TRUE AS is_prefix
            FROM raw_objects
            WHERE common_prefix IS NOT NULL
            GROUP BY common_prefix
        ),
        leaf_objects AS (
            SELECT
                obj_name AS name,
                obj_id AS id,
                obj_updated_at AS updated_at,
                obj_created_at AS created_at,
                obj_last_accessed_at AS last_accessed_at,
                obj_metadata AS metadata,
                obj_version AS version,
                obj_archived_at AS archived_at,
                obj_is_delete_marker AS is_delete_marker,
                obj_is_versioned AS is_versioned,
                FALSE AS is_prefix
            FROM raw_objects
            WHERE common_prefix IS NULL
        ),
        combined AS (
            SELECT * FROM aggregated_prefixes
            UNION ALL
            SELECT * FROM leaf_objects
        ),
        filtered AS (
            SELECT *
            FROM combined
            WHERE (
                $5 = ''
                OR ROW(
                    COALESCE(date_trunc('milliseconds', %I), 'epoch'::timestamptz),
                    name COLLATE "C",
                    %s
                ) %s ROW(
                    -- truncated the same way as the stored value above
                    date_trunc('milliseconds', COALESCE(NULLIF($6, '')::timestamptz, 'epoch'::timestamptz)),
                    $5,
                    $9
                )
            )
        )
        SELECT
            split_part(name, '/', $3) AS key,
            name,
            id,
            updated_at,
            created_at,
            last_accessed_at,
            metadata,
            version,
            archived_at,
            is_delete_marker,
            is_versioned
        FROM filtered
        ORDER BY
            COALESCE(date_trunc('milliseconds', %I), 'epoch'::timestamptz) %s,
            name COLLATE "C" %s,
            COALESCE(version, '') %s
        LIMIT $4
    $sql$,
        v_sort_column,
        v_version_tiebreak,
        v_cursor_op,
        v_sort_column,
        v_sort_order,
        v_sort_order,
        v_sort_order
    );

    -- version is the third tiebreak component for two versions of the same
    -- key tying on both timestamp and name (see filtered CTE / ORDER BY above)
    RETURN QUERY EXECUTE v_query
    USING v_prefix, p_bucket_id, p_level, p_limit, p_start_after, p_sort_column_after, noncurrent_versions, delete_markers, coalesce(p_start_after_version, ''), v_prefix_pattern;
END;
$_$;


ALTER FUNCTION storage.search_by_timestamp(p_prefix text, p_bucket_id text, p_limit integer, p_level integer, p_start_after text, p_sort_order text, p_sort_column text, p_sort_column_after text, noncurrent_versions text, delete_markers text, p_start_after_version text) OWNER TO supabase_storage_admin;

--
-- Name: search_v2(text, text, integer, integer, text, text, text, text, text, text, timestamp with time zone, text, boolean); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.search_v2(prefix text, bucket_name text, limits integer DEFAULT 100, levels integer DEFAULT 1, start_after text DEFAULT ''::text, sort_order text DEFAULT 'asc'::text, sort_column text DEFAULT 'name'::text, sort_column_after text DEFAULT ''::text, noncurrent_versions text DEFAULT 'exclude'::text, delete_markers text DEFAULT 'exclude'::text, start_after_archived_at timestamp with time zone DEFAULT NULL::timestamp with time zone, start_after_version text DEFAULT ''::text, start_after_is_continuation boolean DEFAULT false) RETURNS TABLE(key text, name text, id uuid, updated_at timestamp with time zone, created_at timestamp with time zone, last_accessed_at timestamp with time zone, metadata jsonb, version text, archived_at timestamp with time zone, is_delete_marker boolean, is_versioned boolean)
    LANGUAGE plpgsql STABLE
    AS $$
DECLARE
    v_sort_col text;
    v_sort_ord text;
    v_limit int;
BEGIN
    -- Cap limit to maximum of 1500 records
    v_limit := LEAST(coalesce(limits, 100), 1500);

    -- Validate and normalize sort_order
    v_sort_ord := lower(coalesce(sort_order, 'asc'));
    IF v_sort_ord NOT IN ('asc', 'desc') THEN
        v_sort_ord := 'asc';
    END IF;

    -- Validate and normalize sort_column
    v_sort_col := lower(coalesce(sort_column, 'name'));
    IF v_sort_col NOT IN ('name', 'updated_at', 'created_at') THEN
        v_sort_col := 'name';
    END IF;

    -- Route to appropriate implementation
    IF v_sort_col = 'name' THEN
        -- Use list_objects_with_delimiter for name sorting (most efficient: O(k * log n))
        RETURN QUERY
        SELECT
            split_part(l.name, '/', levels) AS key,
            l.name AS name,
            l.id,
            l.updated_at,
            l.created_at,
            l.last_accessed_at,
            l.metadata,
            l.version,
            l.archived_at,
            l.is_delete_marker,
            l.is_versioned
        FROM storage.list_objects_with_delimiter(
            bucket_name,
            coalesce(prefix, ''),
            '/',
            v_limit,
            CASE WHEN start_after_is_continuation THEN '' ELSE start_after END,
            CASE WHEN start_after_is_continuation THEN start_after ELSE '' END,
            v_sort_ord,
            noncurrent_versions,
            delete_markers,
            start_after_archived_at,
            start_after_version
        ) l;
    ELSE
        -- Use aggregation approach for timestamp sorting
        -- Not efficient for large datasets but supports correct pagination
        RETURN QUERY SELECT * FROM storage.search_by_timestamp(
            prefix, bucket_name, v_limit, levels, start_after,
            v_sort_ord, v_sort_col, sort_column_after,
            noncurrent_versions, delete_markers, start_after_version
        );
    END IF;
END;
$$;


ALTER FUNCTION storage.search_v2(prefix text, bucket_name text, limits integer, levels integer, start_after text, sort_order text, sort_column text, sort_column_after text, noncurrent_versions text, delete_markers text, start_after_archived_at timestamp with time zone, start_after_version text, start_after_is_continuation boolean) OWNER TO supabase_storage_admin;

--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW; 
END;
$$;


ALTER FUNCTION storage.update_updated_at_column() OWNER TO supabase_storage_admin;

--
-- Name: wake_lifecycle_state(); Type: FUNCTION; Schema: storage; Owner: supabase_storage_admin
--

CREATE FUNCTION storage.wake_lifecycle_state() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
BEGIN
    IF TG_OP = 'INSERT' AND NEW.lifecycle_configuration IS NULL THEN
        RETURN NEW;
    END IF;

    PERFORM storage.reconcile_lifecycle_state(NEW.id, false);
    RETURN NEW;
END;
$$;


ALTER FUNCTION storage.wake_lifecycle_state() OWNER TO supabase_storage_admin;

--
-- Name: audit_log_entries; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.audit_log_entries (
    instance_id uuid,
    id uuid NOT NULL,
    payload json,
    created_at timestamp with time zone,
    ip_address character varying(64) DEFAULT ''::character varying NOT NULL
);


ALTER TABLE auth.audit_log_entries OWNER TO supabase_auth_admin;

--
-- Name: TABLE audit_log_entries; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.audit_log_entries IS 'Auth: Audit trail for user actions.';


--
-- Name: custom_oauth_providers; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.custom_oauth_providers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    provider_type text NOT NULL,
    identifier text NOT NULL,
    name text NOT NULL,
    client_id text NOT NULL,
    client_secret text NOT NULL,
    acceptable_client_ids text[] DEFAULT '{}'::text[] NOT NULL,
    scopes text[] DEFAULT '{}'::text[] NOT NULL,
    pkce_enabled boolean DEFAULT true NOT NULL,
    attribute_mapping jsonb DEFAULT '{}'::jsonb NOT NULL,
    authorization_params jsonb DEFAULT '{}'::jsonb NOT NULL,
    enabled boolean DEFAULT true NOT NULL,
    email_optional boolean DEFAULT false NOT NULL,
    issuer text,
    discovery_url text,
    skip_nonce_check boolean DEFAULT false NOT NULL,
    cached_discovery jsonb,
    discovery_cached_at timestamp with time zone,
    authorization_url text,
    token_url text,
    userinfo_url text,
    jwks_uri text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    custom_claims_allowlist text[] DEFAULT '{}'::text[] NOT NULL,
    CONSTRAINT custom_oauth_providers_authorization_url_https CHECK (((authorization_url IS NULL) OR (authorization_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_authorization_url_length CHECK (((authorization_url IS NULL) OR (char_length(authorization_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_client_id_length CHECK (((char_length(client_id) >= 1) AND (char_length(client_id) <= 512))),
    CONSTRAINT custom_oauth_providers_discovery_url_length CHECK (((discovery_url IS NULL) OR (char_length(discovery_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_identifier_format CHECK ((identifier ~ '^[a-z0-9][a-z0-9:-]{0,48}[a-z0-9]$'::text)),
    CONSTRAINT custom_oauth_providers_issuer_length CHECK (((issuer IS NULL) OR ((char_length(issuer) >= 1) AND (char_length(issuer) <= 2048)))),
    CONSTRAINT custom_oauth_providers_jwks_uri_https CHECK (((jwks_uri IS NULL) OR (jwks_uri ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_jwks_uri_length CHECK (((jwks_uri IS NULL) OR (char_length(jwks_uri) <= 2048))),
    CONSTRAINT custom_oauth_providers_name_length CHECK (((char_length(name) >= 1) AND (char_length(name) <= 100))),
    CONSTRAINT custom_oauth_providers_oauth2_requires_endpoints CHECK (((provider_type <> 'oauth2'::text) OR ((authorization_url IS NOT NULL) AND (token_url IS NOT NULL) AND (userinfo_url IS NOT NULL)))),
    CONSTRAINT custom_oauth_providers_oidc_discovery_url_https CHECK (((provider_type <> 'oidc'::text) OR (discovery_url IS NULL) OR (discovery_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_oidc_issuer_https CHECK (((provider_type <> 'oidc'::text) OR (issuer IS NULL) OR (issuer ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_oidc_requires_issuer CHECK (((provider_type <> 'oidc'::text) OR (issuer IS NOT NULL))),
    CONSTRAINT custom_oauth_providers_provider_type_check CHECK ((provider_type = ANY (ARRAY['oauth2'::text, 'oidc'::text]))),
    CONSTRAINT custom_oauth_providers_token_url_https CHECK (((token_url IS NULL) OR (token_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_token_url_length CHECK (((token_url IS NULL) OR (char_length(token_url) <= 2048))),
    CONSTRAINT custom_oauth_providers_userinfo_url_https CHECK (((userinfo_url IS NULL) OR (userinfo_url ~~ 'https://%'::text))),
    CONSTRAINT custom_oauth_providers_userinfo_url_length CHECK (((userinfo_url IS NULL) OR (char_length(userinfo_url) <= 2048)))
);


ALTER TABLE auth.custom_oauth_providers OWNER TO supabase_auth_admin;

--
-- Name: flow_state; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.flow_state (
    id uuid NOT NULL,
    user_id uuid,
    auth_code text,
    code_challenge_method auth.code_challenge_method,
    code_challenge text,
    provider_type text NOT NULL,
    provider_access_token text,
    provider_refresh_token text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    authentication_method text NOT NULL,
    auth_code_issued_at timestamp with time zone,
    invite_token text,
    referrer text,
    oauth_client_state_id uuid,
    linking_target_id uuid,
    email_optional boolean DEFAULT false NOT NULL
);


ALTER TABLE auth.flow_state OWNER TO supabase_auth_admin;

--
-- Name: TABLE flow_state; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.flow_state IS 'Stores metadata for all OAuth/SSO login flows';


--
-- Name: identities; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.identities (
    provider_id text NOT NULL,
    user_id uuid NOT NULL,
    identity_data jsonb NOT NULL,
    provider text NOT NULL,
    last_sign_in_at timestamp with time zone,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    email text GENERATED ALWAYS AS (lower((identity_data ->> 'email'::text))) STORED,
    id uuid DEFAULT gen_random_uuid() NOT NULL
);


ALTER TABLE auth.identities OWNER TO supabase_auth_admin;

--
-- Name: TABLE identities; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.identities IS 'Auth: Stores identities associated to a user.';


--
-- Name: COLUMN identities.email; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON COLUMN auth.identities.email IS 'Auth: Email is a generated column that references the optional email property in the identity_data';


--
-- Name: instances; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.instances (
    id uuid NOT NULL,
    uuid uuid,
    raw_base_config text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone
);


ALTER TABLE auth.instances OWNER TO supabase_auth_admin;

--
-- Name: TABLE instances; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.instances IS 'Auth: Manages users across multiple sites.';


--
-- Name: mfa_amr_claims; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.mfa_amr_claims (
    session_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    authentication_method text NOT NULL,
    id uuid NOT NULL
);


ALTER TABLE auth.mfa_amr_claims OWNER TO supabase_auth_admin;

--
-- Name: TABLE mfa_amr_claims; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.mfa_amr_claims IS 'auth: stores authenticator method reference claims for multi factor authentication';


--
-- Name: mfa_challenges; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.mfa_challenges (
    id uuid NOT NULL,
    factor_id uuid NOT NULL,
    created_at timestamp with time zone NOT NULL,
    verified_at timestamp with time zone,
    ip_address inet NOT NULL,
    otp_code text,
    web_authn_session_data jsonb
);


ALTER TABLE auth.mfa_challenges OWNER TO supabase_auth_admin;

--
-- Name: TABLE mfa_challenges; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.mfa_challenges IS 'auth: stores metadata about challenge requests made';


--
-- Name: mfa_factors; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.mfa_factors (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    friendly_name text,
    factor_type auth.factor_type NOT NULL,
    status auth.factor_status NOT NULL,
    created_at timestamp with time zone NOT NULL,
    updated_at timestamp with time zone NOT NULL,
    secret text,
    phone text,
    last_challenged_at timestamp with time zone,
    web_authn_credential jsonb,
    web_authn_aaguid uuid,
    last_webauthn_challenge_data jsonb
);


ALTER TABLE auth.mfa_factors OWNER TO supabase_auth_admin;

--
-- Name: TABLE mfa_factors; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.mfa_factors IS 'auth: stores metadata about factors';


--
-- Name: COLUMN mfa_factors.last_webauthn_challenge_data; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON COLUMN auth.mfa_factors.last_webauthn_challenge_data IS 'Stores the latest WebAuthn challenge data including attestation/assertion for customer verification';


--
-- Name: mfa_recovery_code_sets; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.mfa_recovery_code_sets (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    mfa_factor_id uuid NOT NULL,
    failed_verification_count integer DEFAULT 0 NOT NULL,
    verification_locked_until timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT mfa_recovery_code_sets_failed_verification_count_check CHECK ((failed_verification_count >= 0))
);


ALTER TABLE auth.mfa_recovery_code_sets OWNER TO supabase_auth_admin;

--
-- Name: mfa_recovery_codes; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.mfa_recovery_codes (
    id uuid NOT NULL,
    mfa_recovery_code_set_id uuid NOT NULL,
    code_hash text NOT NULL,
    consumed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE auth.mfa_recovery_codes OWNER TO supabase_auth_admin;

--
-- Name: oauth_authorizations; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.oauth_authorizations (
    id uuid NOT NULL,
    authorization_id text NOT NULL,
    client_id uuid NOT NULL,
    user_id uuid,
    redirect_uri text NOT NULL,
    scope text NOT NULL,
    state text,
    resource text,
    code_challenge text,
    code_challenge_method auth.code_challenge_method,
    response_type auth.oauth_response_type DEFAULT 'code'::auth.oauth_response_type NOT NULL,
    status auth.oauth_authorization_status DEFAULT 'pending'::auth.oauth_authorization_status NOT NULL,
    authorization_code text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '00:03:00'::interval) NOT NULL,
    approved_at timestamp with time zone,
    nonce text,
    CONSTRAINT oauth_authorizations_authorization_code_length CHECK ((char_length(authorization_code) <= 255)),
    CONSTRAINT oauth_authorizations_code_challenge_length CHECK ((char_length(code_challenge) <= 128)),
    CONSTRAINT oauth_authorizations_expires_at_future CHECK ((expires_at > created_at)),
    CONSTRAINT oauth_authorizations_nonce_length CHECK ((char_length(nonce) <= 255)),
    CONSTRAINT oauth_authorizations_redirect_uri_length CHECK ((char_length(redirect_uri) <= 2048)),
    CONSTRAINT oauth_authorizations_resource_length CHECK ((char_length(resource) <= 2048)),
    CONSTRAINT oauth_authorizations_scope_length CHECK ((char_length(scope) <= 4096)),
    CONSTRAINT oauth_authorizations_state_length CHECK ((char_length(state) <= 4096))
);


ALTER TABLE auth.oauth_authorizations OWNER TO supabase_auth_admin;

--
-- Name: oauth_client_states; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.oauth_client_states (
    id uuid NOT NULL,
    provider_type text NOT NULL,
    code_verifier text,
    created_at timestamp with time zone NOT NULL
);


ALTER TABLE auth.oauth_client_states OWNER TO supabase_auth_admin;

--
-- Name: TABLE oauth_client_states; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.oauth_client_states IS 'Stores OAuth states for third-party provider authentication flows where Supabase acts as the OAuth client.';


--
-- Name: oauth_clients; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.oauth_clients (
    id uuid NOT NULL,
    client_secret_hash text,
    registration_type auth.oauth_registration_type NOT NULL,
    redirect_uris text NOT NULL,
    grant_types text NOT NULL,
    client_name text,
    client_uri text,
    logo_uri text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    client_type auth.oauth_client_type DEFAULT 'confidential'::auth.oauth_client_type NOT NULL,
    token_endpoint_auth_method text NOT NULL,
    CONSTRAINT oauth_clients_client_name_length CHECK ((char_length(client_name) <= 1024)),
    CONSTRAINT oauth_clients_client_uri_length CHECK ((char_length(client_uri) <= 2048)),
    CONSTRAINT oauth_clients_logo_uri_length CHECK ((char_length(logo_uri) <= 2048)),
    CONSTRAINT oauth_clients_token_endpoint_auth_method_check CHECK ((token_endpoint_auth_method = ANY (ARRAY['client_secret_basic'::text, 'client_secret_post'::text, 'none'::text])))
);


ALTER TABLE auth.oauth_clients OWNER TO supabase_auth_admin;

--
-- Name: oauth_consents; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.oauth_consents (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    client_id uuid NOT NULL,
    scopes text NOT NULL,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    revoked_at timestamp with time zone,
    CONSTRAINT oauth_consents_revoked_after_granted CHECK (((revoked_at IS NULL) OR (revoked_at >= granted_at))),
    CONSTRAINT oauth_consents_scopes_length CHECK ((char_length(scopes) <= 2048)),
    CONSTRAINT oauth_consents_scopes_not_empty CHECK ((char_length(TRIM(BOTH FROM scopes)) > 0))
);


ALTER TABLE auth.oauth_consents OWNER TO supabase_auth_admin;

--
-- Name: one_time_tokens; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.one_time_tokens (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    token_type auth.one_time_token_type NOT NULL,
    token_hash text NOT NULL,
    relates_to text NOT NULL,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    CONSTRAINT one_time_tokens_token_hash_check CHECK ((char_length(token_hash) > 0))
);


ALTER TABLE auth.one_time_tokens OWNER TO supabase_auth_admin;

--
-- Name: refresh_tokens; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.refresh_tokens (
    instance_id uuid,
    id bigint NOT NULL,
    token character varying(255),
    user_id character varying(255),
    revoked boolean,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    parent character varying(255),
    session_id uuid
);


ALTER TABLE auth.refresh_tokens OWNER TO supabase_auth_admin;

--
-- Name: TABLE refresh_tokens; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.refresh_tokens IS 'Auth: Store of tokens used to refresh JWT tokens once they expire.';


--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE; Schema: auth; Owner: supabase_auth_admin
--

CREATE SEQUENCE auth.refresh_tokens_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


ALTER SEQUENCE auth.refresh_tokens_id_seq OWNER TO supabase_auth_admin;

--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE OWNED BY; Schema: auth; Owner: supabase_auth_admin
--

ALTER SEQUENCE auth.refresh_tokens_id_seq OWNED BY auth.refresh_tokens.id;


--
-- Name: saml_providers; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.saml_providers (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    entity_id text NOT NULL,
    metadata_xml text NOT NULL,
    metadata_url text,
    attribute_mapping jsonb,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    name_id_format text,
    CONSTRAINT "entity_id not empty" CHECK ((char_length(entity_id) > 0)),
    CONSTRAINT "metadata_url not empty" CHECK (((metadata_url = NULL::text) OR (char_length(metadata_url) > 0))),
    CONSTRAINT "metadata_xml not empty" CHECK ((char_length(metadata_xml) > 0))
);


ALTER TABLE auth.saml_providers OWNER TO supabase_auth_admin;

--
-- Name: TABLE saml_providers; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.saml_providers IS 'Auth: Manages SAML Identity Provider connections.';


--
-- Name: saml_relay_states; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.saml_relay_states (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    request_id text NOT NULL,
    for_email text,
    redirect_to text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    flow_state_id uuid,
    CONSTRAINT "request_id not empty" CHECK ((char_length(request_id) > 0))
);


ALTER TABLE auth.saml_relay_states OWNER TO supabase_auth_admin;

--
-- Name: TABLE saml_relay_states; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.saml_relay_states IS 'Auth: Contains SAML Relay State information for each Service Provider initiated login.';


--
-- Name: schema_migrations; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.schema_migrations (
    version character varying(255) NOT NULL
);


ALTER TABLE auth.schema_migrations OWNER TO supabase_auth_admin;

--
-- Name: TABLE schema_migrations; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.schema_migrations IS 'Auth: Manages updates to the auth system.';


--
-- Name: scim_tokens; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.scim_tokens (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    token_hash text NOT NULL,
    prefix text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone,
    revoked_at timestamp with time zone,
    last_used_at timestamp with time zone,
    CONSTRAINT scim_tokens_expires_at_future CHECK (((expires_at IS NULL) OR (expires_at > created_at))),
    CONSTRAINT scim_tokens_revoked_after_created CHECK (((revoked_at IS NULL) OR (revoked_at >= created_at))),
    CONSTRAINT scim_tokens_token_hash_check CHECK ((token_hash ~ '^[0-9a-f]{64}$'::text))
);


ALTER TABLE auth.scim_tokens OWNER TO supabase_auth_admin;

--
-- Name: scim_users; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.scim_users (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    user_id uuid,
    resource jsonb NOT NULL,
    user_name text GENERATED ALWAYS AS (lower((resource ->> 'userName'::text))) STORED NOT NULL,
    external_id text GENERATED ALWAYS AS ((resource ->> 'externalId'::text)) STORED,
    active boolean GENERATED ALWAYS AS (COALESCE(((resource ->> 'active'::text))::boolean, true)) STORED NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);


ALTER TABLE auth.scim_users OWNER TO supabase_auth_admin;

--
-- Name: sessions; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.sessions (
    id uuid NOT NULL,
    user_id uuid NOT NULL,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    factor_id uuid,
    aal auth.aal_level,
    not_after timestamp with time zone,
    refreshed_at timestamp without time zone,
    user_agent text,
    ip inet,
    tag text,
    oauth_client_id uuid,
    refresh_token_hmac_key text,
    refresh_token_counter bigint,
    scopes text,
    CONSTRAINT sessions_scopes_length CHECK ((char_length(scopes) <= 4096))
);


ALTER TABLE auth.sessions OWNER TO supabase_auth_admin;

--
-- Name: TABLE sessions; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.sessions IS 'Auth: Stores session data associated to a user.';


--
-- Name: COLUMN sessions.not_after; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON COLUMN auth.sessions.not_after IS 'Auth: Not after is a nullable column that contains a timestamp after which the session should be regarded as expired.';


--
-- Name: COLUMN sessions.refresh_token_hmac_key; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON COLUMN auth.sessions.refresh_token_hmac_key IS 'Holds a HMAC-SHA256 key used to sign refresh tokens for this session.';


--
-- Name: COLUMN sessions.refresh_token_counter; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON COLUMN auth.sessions.refresh_token_counter IS 'Holds the ID (counter) of the last issued refresh token.';


--
-- Name: sso_domains; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.sso_domains (
    id uuid NOT NULL,
    sso_provider_id uuid NOT NULL,
    domain text NOT NULL,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    CONSTRAINT "domain not empty" CHECK ((char_length(domain) > 0))
);


ALTER TABLE auth.sso_domains OWNER TO supabase_auth_admin;

--
-- Name: TABLE sso_domains; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.sso_domains IS 'Auth: Manages SSO email address domain mapping to an SSO Identity Provider.';


--
-- Name: sso_providers; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.sso_providers (
    id uuid NOT NULL,
    resource_id text,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    disabled boolean,
    CONSTRAINT "resource_id not empty" CHECK (((resource_id = NULL::text) OR (char_length(resource_id) > 0)))
);


ALTER TABLE auth.sso_providers OWNER TO supabase_auth_admin;

--
-- Name: TABLE sso_providers; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.sso_providers IS 'Auth: Manages SSO identity provider information; see saml_providers for SAML.';


--
-- Name: COLUMN sso_providers.resource_id; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON COLUMN auth.sso_providers.resource_id IS 'Auth: Uniquely identifies a SSO provider according to a user-chosen resource ID (case insensitive), useful in infrastructure as code.';


--
-- Name: users; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.users (
    instance_id uuid,
    id uuid NOT NULL,
    aud character varying(255),
    role character varying(255),
    email character varying(255),
    encrypted_password character varying(255),
    email_confirmed_at timestamp with time zone,
    invited_at timestamp with time zone,
    confirmation_token character varying(255),
    confirmation_sent_at timestamp with time zone,
    recovery_token character varying(255),
    recovery_sent_at timestamp with time zone,
    email_change_token_new character varying(255),
    email_change character varying(255),
    email_change_sent_at timestamp with time zone,
    last_sign_in_at timestamp with time zone,
    raw_app_meta_data jsonb,
    raw_user_meta_data jsonb,
    is_super_admin boolean,
    created_at timestamp with time zone,
    updated_at timestamp with time zone,
    phone text DEFAULT NULL::character varying,
    phone_confirmed_at timestamp with time zone,
    phone_change text DEFAULT ''::character varying,
    phone_change_token character varying(255) DEFAULT ''::character varying,
    phone_change_sent_at timestamp with time zone,
    confirmed_at timestamp with time zone GENERATED ALWAYS AS (LEAST(email_confirmed_at, phone_confirmed_at)) STORED,
    email_change_token_current character varying(255) DEFAULT ''::character varying,
    email_change_confirm_status smallint DEFAULT 0,
    banned_until timestamp with time zone,
    reauthentication_token character varying(255) DEFAULT ''::character varying,
    reauthentication_sent_at timestamp with time zone,
    is_sso_user boolean DEFAULT false NOT NULL,
    deleted_at timestamp with time zone,
    is_anonymous boolean DEFAULT false NOT NULL,
    CONSTRAINT users_email_change_confirm_status_check CHECK (((email_change_confirm_status >= 0) AND (email_change_confirm_status <= 2)))
);


ALTER TABLE auth.users OWNER TO supabase_auth_admin;

--
-- Name: TABLE users; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON TABLE auth.users IS 'Auth: Stores user login data within a secure schema.';


--
-- Name: COLUMN users.is_sso_user; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON COLUMN auth.users.is_sso_user IS 'Auth: Set this column to true when the account comes from SSO. These accounts can have duplicate emails.';


--
-- Name: webauthn_challenges; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.webauthn_challenges (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    challenge_type text NOT NULL,
    session_data jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    CONSTRAINT webauthn_challenges_challenge_type_check CHECK ((challenge_type = ANY (ARRAY['signup'::text, 'registration'::text, 'authentication'::text])))
);


ALTER TABLE auth.webauthn_challenges OWNER TO supabase_auth_admin;

--
-- Name: webauthn_credentials; Type: TABLE; Schema: auth; Owner: supabase_auth_admin
--

CREATE TABLE auth.webauthn_credentials (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    credential_id bytea NOT NULL,
    public_key bytea NOT NULL,
    attestation_type text DEFAULT ''::text NOT NULL,
    aaguid uuid,
    sign_count bigint DEFAULT 0 NOT NULL,
    transports jsonb DEFAULT '[]'::jsonb NOT NULL,
    backup_eligible boolean DEFAULT false NOT NULL,
    backed_up boolean DEFAULT false NOT NULL,
    friendly_name text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    last_used_at timestamp with time zone
);


ALTER TABLE auth.webauthn_credentials OWNER TO supabase_auth_admin;

--
-- Name: accounting_locks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.accounting_locks (
    id uuid NOT NULL
);


ALTER TABLE public.accounting_locks OWNER TO postgres;

--
-- Name: accounting_periods; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.accounting_periods (
    id uuid NOT NULL
);


ALTER TABLE public.accounting_periods OWNER TO postgres;

--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    user_email text,
    action text NOT NULL,
    table_name text NOT NULL,
    record_id text,
    old_data jsonb,
    new_data jsonb,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.audit_logs OWNER TO postgres;

--
-- Name: audit_logs_default; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_logs_default (
    id uuid NOT NULL
);

ALTER TABLE ONLY public.audit_logs_default FORCE ROW LEVEL SECURITY;


ALTER TABLE public.audit_logs_default OWNER TO postgres;

--
-- Name: branches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.branches (
    id uuid NOT NULL
);


ALTER TABLE public.branches OWNER TO postgres;

--
-- Name: confidential_supplier_contracts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.confidential_supplier_contracts (
    contract_id uuid DEFAULT gen_random_uuid() NOT NULL,
    supplier_id text NOT NULL,
    ingredient_id uuid NOT NULL,
    contract_unit_price numeric(14,2) NOT NULL,
    effective_from date NOT NULL,
    effective_to date,
    is_active boolean DEFAULT true NOT NULL,
    idempotency_key text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT confidential_supplier_contracts_check CHECK (((effective_to IS NULL) OR (effective_to >= effective_from))),
    CONSTRAINT confidential_supplier_contracts_contract_unit_price_check CHECK ((contract_unit_price >= (0)::numeric))
);


ALTER TABLE public.confidential_supplier_contracts OWNER TO postgres;

--
-- Name: daily_operating_costs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.daily_operating_costs (
    id uuid NOT NULL
);


ALTER TABLE public.daily_operating_costs OWNER TO postgres;

--
-- Name: dish_bom_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dish_bom_items (
    bom_version_id uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    quantity_per_serving numeric(18,6) NOT NULL,
    unit text NOT NULL,
    waste_percent numeric(18,6) NOT NULL,
    CONSTRAINT dish_bom_items_quantity_per_serving_check CHECK ((quantity_per_serving > (0)::numeric)),
    CONSTRAINT dish_bom_items_unit_check CHECK ((btrim(unit) <> ''::text)),
    CONSTRAINT dish_bom_items_waste_percent_check CHECK ((waste_percent >= (0)::numeric))
);


ALTER TABLE public.dish_bom_items OWNER TO postgres;

--
-- Name: dish_bom_versions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.dish_bom_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    dish_id uuid NOT NULL,
    version integer NOT NULL,
    status text DEFAULT 'DRAFT'::text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    approved_by uuid,
    approved_at timestamp with time zone,
    create_key uuid NOT NULL,
    create_payload jsonb NOT NULL,
    approval_key uuid,
    CONSTRAINT dish_bom_versions_check CHECK ((((status = 'DRAFT'::text) AND (approved_by IS NULL) AND (approved_at IS NULL) AND (approval_key IS NULL)) OR ((status = ANY (ARRAY['APPROVED'::text, 'SUPERSEDED'::text])) AND (approved_by IS NOT NULL) AND (approved_at IS NOT NULL) AND (approval_key IS NOT NULL)))),
    CONSTRAINT dish_bom_versions_status_check CHECK ((status = ANY (ARRAY['DRAFT'::text, 'APPROVED'::text, 'SUPERSEDED'::text]))),
    CONSTRAINT dish_bom_versions_version_check CHECK ((version > 0))
);


ALTER TABLE public.dish_bom_versions OWNER TO postgres;

--
-- Name: document_folders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document_folders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying(255) NOT NULL,
    parent_id uuid,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.document_folders OWNER TO postgres;

--
-- Name: document_lines; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document_lines (
    id uuid NOT NULL
);


ALTER TABLE public.document_lines OWNER TO postgres;

--
-- Name: document_metadata; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document_metadata (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    folder_id uuid,
    name character varying(255) NOT NULL,
    file_url text NOT NULL,
    file_type character varying(100),
    file_size integer,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.document_metadata OWNER TO postgres;

--
-- Name: document_sequences; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.document_sequences (
    id uuid NOT NULL
);


ALTER TABLE public.document_sequences OWNER TO postgres;

--
-- Name: documents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.documents (
    id uuid NOT NULL
);


ALTER TABLE public.documents OWNER TO postgres;

--
-- Name: fefo_export_allocations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.fefo_export_allocations (
    export_id uuid NOT NULL,
    batch_id uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    quantity numeric NOT NULL,
    unit_cost numeric NOT NULL,
    expiry_date date,
    CONSTRAINT fefo_export_allocations_quantity_check CHECK ((quantity > (0)::numeric)),
    CONSTRAINT fefo_export_allocations_unit_cost_check CHECK ((unit_cost >= (0)::numeric))
);


ALTER TABLE public.fefo_export_allocations OWNER TO postgres;

--
-- Name: fefo_export_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.fefo_export_requests (
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    export_id uuid NOT NULL,
    export_code text NOT NULL,
    export_date date NOT NULL,
    export_type text NOT NULL,
    notes text,
    warehouses text[] NOT NULL,
    items jsonb NOT NULL
);


ALTER TABLE public.fefo_export_requests OWNER TO postgres;

--
-- Name: hnm_approval_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_approval_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    request_code character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    creator_name character varying(255),
    amount numeric DEFAULT 0,
    status character varying(50) DEFAULT 'PENDING'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.hnm_approval_requests OWNER TO postgres;

--
-- Name: hnm_attendance; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_attendance (
    staff_id uuid,
    work_date date,
    status text,
    shift_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    staff_code character varying(50),
    staff_name character varying(255),
    shift_type character varying(50),
    check_in_time timestamp with time zone,
    check_out_time timestamp with time zone,
    source character varying(50) DEFAULT 'MANUAL'::character varying,
    notes text
);


ALTER TABLE public.hnm_attendance OWNER TO postgres;

--
-- Name: hnm_audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    action character varying(255),
    table_name character varying(100),
    record_id uuid,
    performed_by uuid,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);


ALTER TABLE public.hnm_audit_logs OWNER TO postgres;

--
-- Name: hnm_candidates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_candidates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    campaign_id uuid,
    full_name character varying(255) NOT NULL,
    phone character varying(20),
    email character varying(100),
    status character varying(50) DEFAULT 'PENDING'::character varying,
    cv_url text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    position_applied character varying(100)
);


ALTER TABLE public.hnm_candidates OWNER TO postgres;

--
-- Name: hnm_canteen_shifts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_canteen_shifts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    shift_date date DEFAULT CURRENT_DATE,
    shift_type character varying(50),
    status character varying(50) DEFAULT 'PENDING'::character varying
);


ALTER TABLE public.hnm_canteen_shifts OWNER TO postgres;

--
-- Name: hnm_contract_addenda; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_contract_addenda (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    contract_id uuid NOT NULL,
    idempotency_key uuid NOT NULL,
    addendum_code text NOT NULL,
    title text NOT NULL,
    effective_from date NOT NULL,
    effective_to date,
    value_delta numeric(14,2) DEFAULT 0 NOT NULL,
    description text NOT NULL,
    status text DEFAULT 'DRAFT'::text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hnm_contract_addenda_check CHECK (((effective_to IS NULL) OR (effective_to >= effective_from))),
    CONSTRAINT hnm_contract_addenda_status_check CHECK ((status = 'DRAFT'::text))
);


ALTER TABLE public.hnm_contract_addenda OWNER TO postgres;

--
-- Name: hnm_contracts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_contracts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    contract_code character varying(50) NOT NULL,
    partner_name character varying(255) NOT NULL,
    start_date date,
    end_date date,
    total_value numeric DEFAULT 0,
    paid_amount numeric DEFAULT 0,
    status character varying(50) DEFAULT 'ACTIVE'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.hnm_contracts OWNER TO postgres;

--
-- Name: hnm_correspondences; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_correspondences (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    document_number character varying(255),
    sign_date timestamp with time zone DEFAULT timezone('utc'::text, now()),
    summary text,
    sender character varying(255),
    recipient character varying(255),
    type character varying(50) DEFAULT 'INCOMING'::character varying,
    status character varying(50) DEFAULT 'PENDING'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    created_by uuid,
    file_url text,
    attachment_url text,
    file_name text,
    document_url text,
    doc_type character varying(50) DEFAULT 'IN'::character varying,
    doc_number character varying(255),
    title text,
    sender_receiver character varying(255)
);


ALTER TABLE public.hnm_correspondences OWNER TO postgres;

--
-- Name: hnm_csat_corrections; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_csat_corrections (
    idempotency_key uuid NOT NULL,
    survey_id uuid NOT NULL,
    created_by uuid NOT NULL,
    reason text NOT NULL,
    request jsonb NOT NULL,
    before_data jsonb NOT NULL,
    after_data jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


ALTER TABLE public.hnm_csat_corrections OWNER TO postgres;

--
-- Name: hnm_daily_menus; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_daily_menus (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    menu_date date DEFAULT CURRENT_DATE,
    meal_type character varying(50) DEFAULT 'Món chính'::character varying,
    dish_name character varying(255) NOT NULL,
    price numeric DEFAULT 0,
    status character varying(50) DEFAULT 'ACTIVE'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    distributed_at timestamp with time zone
);


ALTER TABLE public.hnm_daily_menus OWNER TO postgres;

--
-- Name: hnm_departments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_departments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    department_code character varying(50) NOT NULL,
    department_name character varying(255) NOT NULL,
    building character varying(100),
    floor character varying(20),
    head_nurse character varying(150),
    phone character varying(20),
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);


ALTER TABLE public.hnm_departments OWNER TO postgres;

--
-- Name: hnm_diets; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_diets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    diet_code character varying(50) NOT NULL,
    diet_name character varying(255) NOT NULL,
    description text,
    status character varying(50) DEFAULT 'ACTIVE'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);


ALTER TABLE public.hnm_diets OWNER TO postgres;

--
-- Name: hnm_dish_bom; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_dish_bom (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    dish_name character varying(255) NOT NULL,
    ingredient_name character varying(255) NOT NULL,
    quantity numeric DEFAULT 0,
    unit character varying(50),
    waste_rate numeric DEFAULT 0,
    status character varying(50) DEFAULT 'DRAFT'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    net_quantity numeric DEFAULT 0,
    waste_percent numeric DEFAULT 0,
    quantity_per_serving numeric DEFAULT 0
);


ALTER TABLE public.hnm_dish_bom OWNER TO postgres;

--
-- Name: hnm_dish_boms; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_dish_boms (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    material_name text NOT NULL,
    gross_quantity numeric NOT NULL,
    net_quantity numeric NOT NULL,
    unit text NOT NULL,
    yield_rate numeric GENERATED ALWAYS AS (round(((net_quantity / gross_quantity) * (100)::numeric), 1)) STORED,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT hnm_dish_boms_check CHECK (((net_quantity > (0)::numeric) AND (net_quantity <= gross_quantity))),
    CONSTRAINT hnm_dish_boms_gross_quantity_check CHECK ((gross_quantity > (0)::numeric))
);


ALTER TABLE public.hnm_dish_boms OWNER TO postgres;

--
-- Name: hnm_dishes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_dishes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    dish_name character varying(255) NOT NULL,
    category character varying(100),
    price numeric DEFAULT 0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.hnm_dishes OWNER TO postgres;

--
-- Name: hnm_distribution_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_distribution_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    staff_code character varying(50) NOT NULL,
    staff_name character varying(255),
    dish_name character varying(255),
    distribution_time timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    status character varying(50) DEFAULT 'SUCCESS'::character varying
);


ALTER TABLE public.hnm_distribution_history OWNER TO postgres;

--
-- Name: hnm_distribution_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_distribution_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    staff_code character varying(50) NOT NULL,
    staff_name character varying(255),
    dish_name character varying(255) NOT NULL,
    distribution_time timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    status character varying(50) DEFAULT 'SUCCESS'::character varying,
    distributed_at timestamp with time zone
);


ALTER TABLE public.hnm_distribution_logs OWNER TO postgres;

--
-- Name: hnm_documents_repository; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_documents_repository (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    doc_code text NOT NULL,
    title text NOT NULL,
    doc_type text NOT NULL,
    version text DEFAULT 'V1.0'::text,
    approval_status text DEFAULT 'Draft'::text,
    effective_date date,
    department text DEFAULT 'Toàn Công Ty'::text,
    file_url text,
    content_json jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.hnm_documents_repository OWNER TO postgres;

--
-- Name: hnm_food_cost_actions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_food_cost_actions (
    report_id uuid NOT NULL,
    action_type text NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hnm_food_cost_actions_action_type_check CHECK ((action_type = 'RCA_CAPA_CEO'::text)),
    CONSTRAINT hnm_food_cost_actions_status_check CHECK ((status = ANY (ARRAY['PENDING'::text, 'SUBMITTED'::text])))
);


ALTER TABLE public.hnm_food_cost_actions OWNER TO postgres;

--
-- Name: hnm_food_safety_alerts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_food_safety_alerts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    incident_id uuid NOT NULL,
    recipient_role text NOT NULL,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT hnm_food_safety_alerts_recipient_role_check CHECK ((recipient_role = ANY (ARRAY['CHEF'::text, 'QA'::text])))
);


ALTER TABLE public.hnm_food_safety_alerts OWNER TO postgres;

--
-- Name: hnm_incidents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_incidents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    incident_date timestamp with time zone DEFAULT now(),
    incident_type character varying(100),
    description text,
    severity character varying(50),
    status character varying(50) DEFAULT 'OPEN'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.hnm_incidents OWNER TO postgres;

--
-- Name: hnm_inventory_transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_inventory_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id uuid NOT NULL,
    transaction_type character varying(20) NOT NULL,
    quantity numeric DEFAULT 0 NOT NULL,
    note text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    created_by uuid,
    supplier_id text
);


ALTER TABLE public.hnm_inventory_transactions OWNER TO postgres;

--
-- Name: hnm_management_report_changes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_management_report_changes (
    idempotency_key uuid NOT NULL,
    original_id uuid NOT NULL,
    replacement_id uuid,
    action text NOT NULL,
    request_payload jsonb,
    reason text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_management_report_changes_action_check CHECK ((action = ANY (ARRAY['REVISE'::text, 'ARCHIVE'::text])))
);


ALTER TABLE public.hnm_management_report_changes OWNER TO postgres;

--
-- Name: hnm_meal_distributions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_meal_distributions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    staff_code character varying(50) NOT NULL,
    staff_name character varying(255),
    dish_name character varying(255),
    distribution_time timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    status character varying(50) DEFAULT 'SUCCESS'::character varying,
    distributed_at timestamp with time zone
);


ALTER TABLE public.hnm_meal_distributions OWNER TO postgres;

--
-- Name: hnm_menu_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_menu_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category text NOT NULL,
    station_name text NOT NULL,
    item_name text NOT NULL,
    price numeric(14,2) DEFAULT 0 NOT NULL,
    unit text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.hnm_menu_items OWNER TO postgres;

--
-- Name: hnm_menus; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_menus (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    dish_name character varying(255) NOT NULL,
    price numeric DEFAULT 0,
    meal_type character varying(50) DEFAULT 'Món chính'::character varying,
    category character varying(100),
    status character varying(50) DEFAULT 'ACTIVE'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.hnm_menus OWNER TO postgres;

--
-- Name: hnm_payroll; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_payroll (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid,
    month_year character varying(7),
    base_salary numeric DEFAULT 0,
    allowance numeric DEFAULT 0,
    deduction numeric DEFAULT 0,
    net_salary numeric DEFAULT 0,
    status character varying(50) DEFAULT 'DRAFT'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.hnm_payroll OWNER TO postgres;

--
-- Name: hnm_payrolls; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_payrolls (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    staff_id uuid,
    month_year text,
    total_salary numeric,
    status text,
    created_at timestamp with time zone DEFAULT now(),
    work_days numeric DEFAULT 0,
    early_leave_count integer DEFAULT 0,
    base_salary numeric DEFAULT 0,
    actual_salary numeric DEFAULT 0,
    allowance numeric DEFAULT 0,
    insurance numeric DEFAULT 0,
    advance numeric DEFAULT 0,
    penalty numeric DEFAULT 0,
    net_salary numeric DEFAULT 0
);


ALTER TABLE public.hnm_payrolls OWNER TO postgres;

--
-- Name: hnm_pos_device_credentials; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_pos_device_credentials (
    device_id uuid NOT NULL,
    credential_hash text NOT NULL,
    enrolled_by uuid NOT NULL
);


ALTER TABLE public.hnm_pos_device_credentials OWNER TO postgres;

--
-- Name: hnm_pos_device_sync_status; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_pos_device_sync_status (
    shift_date date NOT NULL,
    device_id uuid NOT NULL,
    synced boolean DEFAULT false NOT NULL,
    CONSTRAINT hnm_pos_device_sync_status_synced_check CHECK ((synced = false))
);


ALTER TABLE public.hnm_pos_device_sync_status OWNER TO postgres;

--
-- Name: hnm_pos_orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_pos_orders (
    id uuid NOT NULL
);


ALTER TABLE public.hnm_pos_orders OWNER TO postgres;

--
-- Name: hnm_products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_code character varying(50) NOT NULL,
    product_name character varying(255) NOT NULL,
    category character varying(100) DEFAULT 'GENERAL'::character varying,
    selling_price numeric DEFAULT 0,
    unit character varying(50) DEFAULT 'Phần'::character varying,
    status character varying(50) DEFAULT 'ACTIVE'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    barcode character varying(50),
    cost_price numeric DEFAULT 0,
    stock_quantity numeric DEFAULT 0,
    image_url text,
    expiry_date date,
    brand character varying(100),
    origin character varying(100),
    unit_conversion character varying(100),
    initial_stock numeric DEFAULT 0
);


ALTER TABLE public.hnm_products OWNER TO postgres;

--
-- Name: hnm_recruitment_campaigns; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_recruitment_campaigns (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    campaign_code character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    department character varying(100),
    status character varying(50) DEFAULT 'OPEN'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    quantity integer DEFAULT 1
);


ALTER TABLE public.hnm_recruitment_campaigns OWNER TO postgres;

--
-- Name: hnm_salary_scales; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_salary_scales (
    id uuid NOT NULL,
    job_title text,
    base_salary numeric,
    allowance numeric,
    insurance_rate numeric,
    updated_at timestamp with time zone,
    created_at timestamp with time zone
);


ALTER TABLE public.hnm_salary_scales OWNER TO postgres;

--
-- Name: hnm_staff_profiles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_staff_profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_code character varying(50) NOT NULL,
    full_name character varying(255) NOT NULL,
    department character varying(100),
    job_title character varying(100),
    base_salary numeric DEFAULT 0,
    status character varying(50) DEFAULT 'Active'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now())
);


ALTER TABLE public.hnm_staff_profiles OWNER TO postgres;

--
-- Name: hnm_staffs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_staffs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    full_name character varying(255) NOT NULL,
    phone character varying(20),
    department character varying(100),
    "position" character varying(100),
    status character varying(50) DEFAULT 'ACTIVE'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    employee_code character varying(50)
);


ALTER TABLE public.hnm_staffs OWNER TO postgres;

--
-- Name: hnm_stocktake_audit_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_stocktake_audit_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    session_id uuid NOT NULL,
    action text NOT NULL,
    actor_id uuid NOT NULL,
    details jsonb,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_stocktake_audit_logs_action_check CHECK ((action = ANY (ARRAY['SUBMIT'::text, 'APPROVE'::text, 'REJECT'::text])))
);


ALTER TABLE public.hnm_stocktake_audit_logs OWNER TO postgres;

--
-- Name: hnm_stocktake_lines; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_stocktake_lines (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    session_id uuid NOT NULL,
    batch_id uuid NOT NULL,
    batch_code text,
    ingredient_id text,
    ingredient_name text,
    warehouse text,
    expiry_date date,
    unit text,
    system_qty numeric(14,3) NOT NULL,
    actual_qty numeric(14,3),
    counted_by uuid,
    counted_at timestamp with time zone,
    CONSTRAINT hnm_stocktake_lines_actual_qty_check CHECK (((actual_qty IS NULL) OR (actual_qty >= (0)::numeric))),
    CONSTRAINT hnm_stocktake_lines_system_qty_check CHECK ((system_qty >= (0)::numeric))
);


ALTER TABLE public.hnm_stocktake_lines OWNER TO postgres;

--
-- Name: hnm_stocktake_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_stocktake_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    stocktake_code text NOT NULL,
    warehouse text NOT NULL,
    stocktake_date date NOT NULL,
    notes text,
    status text DEFAULT 'DRAFT'::text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    submitted_by uuid,
    submitted_at timestamp with time zone,
    approved_by uuid,
    approved_at timestamp with time zone,
    approval_idempotency_key uuid,
    CONSTRAINT hnm_stocktake_sessions_status_check CHECK ((status = ANY (ARRAY['DRAFT'::text, 'SUBMITTED'::text, 'APPROVED'::text])))
);


ALTER TABLE public.hnm_stocktake_sessions OWNER TO postgres;

--
-- Name: hnm_supplier_assessments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_supplier_assessments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    supplier_id text NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    quality numeric NOT NULL,
    delivery numeric NOT NULL,
    cooperation numeric NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_supplier_assessments_check CHECK ((period_end >= period_start)),
    CONSTRAINT hnm_supplier_assessments_cooperation_check CHECK (((cooperation >= (0)::numeric) AND (cooperation <= (20)::numeric))),
    CONSTRAINT hnm_supplier_assessments_delivery_check CHECK (((delivery >= (0)::numeric) AND (delivery <= (30)::numeric))),
    CONSTRAINT hnm_supplier_assessments_quality_check CHECK (((quality >= (0)::numeric) AND (quality <= (40)::numeric)))
);


ALTER TABLE public.hnm_supplier_assessments OWNER TO postgres;

--
-- Name: hnm_supplier_ncr; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_supplier_ncr (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    supplier_id text NOT NULL,
    report_code text NOT NULL,
    incident_date date NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    location text,
    description text
);


ALTER TABLE public.hnm_supplier_ncr OWNER TO postgres;

--
-- Name: hnm_supplier_price_positions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_supplier_price_positions (
    user_id uuid NOT NULL,
    position_code text NOT NULL,
    assigned_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
    CONSTRAINT hnm_supplier_price_positions_position_code_check CHECK ((position_code = ANY (ARRAY['TQL_DU_AN'::text, 'KE_TOAN_DU_AN'::text])))
);


ALTER TABLE public.hnm_supplier_price_positions OWNER TO postgres;

--
-- Name: hnm_surveys; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_surveys (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    customer_name character varying(255),
    customer_phone character varying(50),
    food_rating integer DEFAULT 0,
    service_rating integer DEFAULT 0,
    hygiene_rating integer DEFAULT 0,
    comments text,
    status character varying(50) DEFAULT 'NEW'::character varying,
    cleanliness integer DEFAULT 0,
    food_quality integer DEFAULT 0,
    service_attitude integer DEFAULT 0,
    room_number character varying(50),
    patient_name character varying(255),
    created_by uuid,
    feedback text,
    channel character varying(50),
    room_bed character varying(50),
    meal_quality integer DEFAULT 0
);


ALTER TABLE public.hnm_surveys OWNER TO postgres;

--
-- Name: hnm_therapeutic_orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_therapeutic_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_date date,
    meal_session text,
    diet_code text,
    status text,
    total_price numeric,
    production_batch_id uuid,
    patient_pid text,
    patient_name text,
    department text,
    room_bed text,
    created_at timestamp with time zone DEFAULT now(),
    doctor text,
    diagnosis text,
    formula text,
    details text
);


ALTER TABLE public.hnm_therapeutic_orders OWNER TO postgres;

--
-- Name: hnm_training_catalog_changes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_training_catalog_changes (
    idempotency_key uuid NOT NULL,
    item_id uuid NOT NULL,
    actor_id uuid NOT NULL,
    request jsonb NOT NULL,
    result jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


ALTER TABLE public.hnm_training_catalog_changes OWNER TO postgres;

--
-- Name: hnm_violations; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_violations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    violation_date date DEFAULT CURRENT_DATE,
    employee_name character varying(255),
    violation_content text,
    department character varying(100),
    penalty_amount numeric DEFAULT 0,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    employee_id uuid,
    deduction_amount numeric DEFAULT 0,
    area character varying(255),
    rule_basis text,
    notes text,
    location character varying(255),
    rule_reference text,
    content text,
    reason text,
    violation_type character varying(100),
    severity character varying(50),
    status character varying(50) DEFAULT 'PENDING'::character varying,
    reporter_name character varying(255),
    image_url text
);


ALTER TABLE public.hnm_violations OWNER TO postgres;

--
-- Name: hnm_visual_quiz_changes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_visual_quiz_changes (
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    request jsonb NOT NULL,
    result jsonb NOT NULL
);


ALTER TABLE public.hnm_visual_quiz_changes OWNER TO postgres;

--
-- Name: hnm_waste_archive_log; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_waste_archive_log (
    waste_id uuid NOT NULL,
    archived_by uuid NOT NULL,
    reason text NOT NULL,
    archived_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


ALTER TABLE public.hnm_waste_archive_log OWNER TO postgres;

--
-- Name: hnm_waste_revisions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.hnm_waste_revisions (
    idempotency_key uuid NOT NULL,
    waste_id uuid NOT NULL,
    created_by uuid NOT NULL,
    expected_revision integer NOT NULL,
    requested_quantity numeric NOT NULL,
    reason text NOT NULL,
    before_data jsonb NOT NULL,
    after_data jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);


ALTER TABLE public.hnm_waste_revisions OWNER TO postgres;

--
-- Name: ingredient_receipt_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ingredient_receipt_requests (
    idempotency_key uuid NOT NULL,
    created_by uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    batch_id uuid NOT NULL,
    batch_code text,
    quantity numeric NOT NULL,
    expiry_date date NOT NULL,
    unit_cost numeric NOT NULL,
    received_at timestamp with time zone NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.ingredient_receipt_requests OWNER TO postgres;

--
-- Name: ingredients; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.ingredients (
    ingredient_id text DEFAULT gen_random_uuid() NOT NULL,
    ingredient_code text,
    item_name text NOT NULL,
    ingredient_name text,
    standard_price numeric(14,2) DEFAULT 0,
    import_price numeric(14,2),
    unit text DEFAULT 'kg'::text NOT NULL,
    unit_of_measure text,
    stock_quantity numeric(14,3) DEFAULT 0,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    category character varying(100),
    sub_category character varying(100),
    storage_type character varying(50),
    min_stock_level numeric DEFAULT 0,
    initial_stock numeric DEFAULT 0,
    specification text,
    recovery_rate numeric DEFAULT 100,
    waste_rate numeric DEFAULT 0,
    category_large text,
    category_small text
);


ALTER TABLE public.ingredients OWNER TO postgres;

--
-- Name: inventory_batches; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.inventory_batches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    batch_code text,
    ingredient_id text,
    qty numeric(14,3) DEFAULT 0 NOT NULL,
    expiry_date date,
    unit_cost numeric(14,2) DEFAULT 0,
    received_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    name text,
    warehouse text,
    unit text,
    cost numeric,
    source_po_id uuid,
    CONSTRAINT inventory_batches_qty_check CHECK ((qty >= (0)::numeric))
);


ALTER TABLE public.inventory_batches OWNER TO postgres;

--
-- Name: outbox_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.outbox_events (
    id uuid NOT NULL
);


ALTER TABLE public.outbox_events OWNER TO postgres;

--
-- Name: products; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.products (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    product_id text DEFAULT gen_random_uuid() NOT NULL,
    name text,
    product_name text,
    sku text,
    price numeric(14,2) DEFAULT 0,
    product_price numeric(14,2),
    category text,
    unit text DEFAULT 'sp'::text NOT NULL,
    stock_quantity numeric(14,3) DEFAULT 0,
    expiry_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    barcode text,
    selling_price numeric(14,2) DEFAULT 0,
    status text DEFAULT 'ACTIVE'::text
);


ALTER TABLE public.products OWNER TO postgres;

--
-- Name: purchase_order_details; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.purchase_order_details (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    po_id uuid,
    ingredient_id text,
    quantity numeric,
    unit text,
    unit_price numeric,
    total_price numeric,
    clean_norm_per_serving numeric,
    estimated_servings numeric,
    recovery_rate numeric,
    approved_buffer_rate numeric,
    package_size numeric
);


ALTER TABLE public.purchase_order_details OWNER TO postgres;

--
-- Name: purchase_order_items; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.purchase_order_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    po_id uuid NOT NULL,
    product_id uuid NOT NULL,
    quantity numeric DEFAULT 1 NOT NULL,
    unit_price numeric DEFAULT 0 NOT NULL
);


ALTER TABLE public.purchase_order_items OWNER TO postgres;

--
-- Name: purchase_orders; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.purchase_orders (
    po_id uuid DEFAULT gen_random_uuid() NOT NULL,
    po_code text,
    supplier_id text,
    order_date date,
    notes text,
    total_amount numeric,
    status text,
    created_at timestamp with time zone DEFAULT now(),
    receipt_idempotency_key text,
    master02_key uuid,
    master02_request jsonb
);


ALTER TABLE public.purchase_orders OWNER TO postgres;

--
-- Name: role_permissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.role_permissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    role text NOT NULL,
    module text NOT NULL,
    can_read boolean DEFAULT false,
    can_write boolean DEFAULT false,
    can_delete boolean DEFAULT false
);


ALTER TABLE public.role_permissions OWNER TO postgres;

--
-- Name: sabl_delivery_actions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sabl_delivery_actions (
    idempotency_key uuid NOT NULL,
    order_id uuid NOT NULL,
    action text NOT NULL,
    result jsonb NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.sabl_delivery_actions OWNER TO postgres;

--
-- Name: sabl_delivery_incidents; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sabl_delivery_incidents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    batch_id uuid NOT NULL,
    order_id uuid NOT NULL,
    form_code text NOT NULL,
    reason text NOT NULL,
    notify_role text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT sabl_delivery_incidents_form_code_check CHECK ((form_code = 'C.5.01-BM'::text)),
    CONSTRAINT sabl_delivery_incidents_notify_role_check CHECK ((notify_role = 'BEP_TRUONG'::text))
);


ALTER TABLE public.sabl_delivery_incidents OWNER TO postgres;

--
-- Name: sabl_delivery_records; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sabl_delivery_records (
    order_id uuid NOT NULL,
    batch_id uuid NOT NULL,
    status text NOT NULL,
    vehicle_code text NOT NULL,
    vehicle_type text NOT NULL,
    dispatch_temp numeric NOT NULL,
    cooking_end_at timestamp with time zone NOT NULL,
    dispatched_at timestamp with time zone DEFAULT now() NOT NULL,
    route text,
    handoff_temp numeric,
    handoff_at timestamp with time zone,
    nurse_signature text,
    bedside_at timestamp with time zone,
    waiting_minutes integer,
    nurse_note text,
    collection_vehicle_code text,
    collection_vehicle_type text,
    tray_collection_at timestamp with time zone,
    tray_collection_late boolean DEFAULT false NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT sabl_delivery_records_collection_vehicle_type_check CHECK (((collection_vehicle_type IS NULL) OR (collection_vehicle_type = 'DIRTY_TRAY'::text))),
    CONSTRAINT sabl_delivery_records_dispatch_temp_check CHECK ((dispatch_temp >= (60)::numeric)),
    CONSTRAINT sabl_delivery_records_status_check CHECK ((status = ANY (ARRAY['DISPATCHED'::text, 'IN_TRANSIT'::text, 'HANDED_OFF'::text, 'WAITING_PATIENT'::text, 'HANDOVER_TO_NURSE'::text, 'DELIVERED'::text, 'COLLECTED'::text, 'RECALLED'::text]))),
    CONSTRAINT sabl_delivery_records_vehicle_type_check CHECK ((vehicle_type = 'CLEAN_SABL'::text)),
    CONSTRAINT sabl_delivery_records_waiting_minutes_check CHECK (((waiting_minutes IS NULL) OR (waiting_minutes >= 0)))
);


ALTER TABLE public.sabl_delivery_records OWNER TO postgres;

--
-- Name: sales_transactions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.sales_transactions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    transaction_code text,
    items_json jsonb DEFAULT '[]'::jsonb NOT NULL,
    method text DEFAULT 'CASH'::text NOT NULL,
    total_gross_amount numeric(14,2) DEFAULT 0 NOT NULL,
    amount_collected numeric(14,2) DEFAULT 0 NOT NULL,
    customer_type text DEFAULT 'RETAIL'::text NOT NULL,
    status text DEFAULT 'COMPLETED'::text NOT NULL,
    floor smallint,
    location text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    idempotency_key uuid,
    idempotency_payload jsonb,
    pos_device_id uuid,
    CONSTRAINT sales_transactions_amount_collected_check CHECK ((amount_collected >= (0)::numeric)),
    CONSTRAINT sales_transactions_method_check CHECK ((method = ANY (ARRAY['CASH'::text, 'QR_TRANSFER'::text]))),
    CONSTRAINT sales_transactions_total_gross_amount_check CHECK ((total_gross_amount >= (0)::numeric))
);


ALTER TABLE public.sales_transactions OWNER TO postgres;

--
-- Name: settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.settings (
    key text NOT NULL,
    value text DEFAULT ''::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.settings OWNER TO postgres;

--
-- Name: shifts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.shifts (
    shift_id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    shift_date date NOT NULL,
    shift_type text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    staff_id uuid,
    CONSTRAINT shifts_shift_type_check CHECK ((shift_type = ANY (ARRAY['SANG'::text, 'CHIEU'::text, 'TOI'::text, 'TRUA'::text])))
);


ALTER TABLE public.shifts OWNER TO postgres;

--
-- Name: staff; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.staff (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    staff_code text,
    full_name text,
    "position" character varying(100),
    department character varying(100),
    base_salary numeric DEFAULT 0,
    allowance numeric DEFAULT 0,
    insurance_salary numeric DEFAULT 0,
    seniority numeric DEFAULT 0,
    bonus numeric DEFAULT 0,
    net_income numeric DEFAULT 0,
    status character varying(50) DEFAULT 'Active'::character varying,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    agree_income numeric DEFAULT 0,
    work_days numeric DEFAULT 0,
    overtime_hours numeric DEFAULT 0,
    overtime_pay numeric DEFAULT 0,
    allowances numeric DEFAULT 0,
    penalty numeric DEFAULT 0,
    advance numeric DEFAULT 0,
    tax numeric DEFAULT 0,
    job_title character varying(100),
    phone character varying(20),
    email character varying(100),
    bank_account character varying(50),
    updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()),
    ot_hour_1 numeric DEFAULT 0,
    work_day_1 numeric DEFAULT 0,
    ot_pay_1 numeric DEFAULT 0,
    allowance_1 numeric DEFAULT 0,
    bonus_1 numeric DEFAULT 0,
    ot_hour_2 numeric DEFAULT 0,
    work_day_2 numeric DEFAULT 0,
    ot_pay_2 numeric DEFAULT 0,
    allowance_2 numeric DEFAULT 0,
    bonus_2 numeric DEFAULT 0,
    ot_hour_3 numeric DEFAULT 0,
    work_day_3 numeric DEFAULT 0,
    ot_pay_3 numeric DEFAULT 0,
    allowance_3 numeric DEFAULT 0,
    bonus_3 numeric DEFAULT 0,
    ot_hour_4 numeric DEFAULT 0,
    work_day_4 numeric DEFAULT 0,
    ot_pay_4 numeric DEFAULT 0,
    allowance_4 numeric DEFAULT 0,
    bonus_4 numeric DEFAULT 0,
    ot_hour_5 numeric DEFAULT 0,
    work_day_5 numeric DEFAULT 0,
    ot_pay_5 numeric DEFAULT 0,
    allowance_5 numeric DEFAULT 0,
    bonus_5 numeric DEFAULT 0,
    ot_hour_6 numeric DEFAULT 0,
    work_day_6 numeric DEFAULT 0,
    ot_pay_6 numeric DEFAULT 0,
    allowance_6 numeric DEFAULT 0,
    bonus_6 numeric DEFAULT 0,
    ot_hour_7 numeric DEFAULT 0,
    work_day_7 numeric DEFAULT 0,
    ot_pay_7 numeric DEFAULT 0,
    allowance_7 numeric DEFAULT 0,
    bonus_7 numeric DEFAULT 0,
    ot_hour_8 numeric DEFAULT 0,
    work_day_8 numeric DEFAULT 0,
    ot_pay_8 numeric DEFAULT 0,
    allowance_8 numeric DEFAULT 0,
    bonus_8 numeric DEFAULT 0,
    ot_hour_9 numeric DEFAULT 0,
    work_day_9 numeric DEFAULT 0,
    ot_pay_9 numeric DEFAULT 0,
    allowance_9 numeric DEFAULT 0,
    bonus_9 numeric DEFAULT 0,
    ot_hour_10 numeric DEFAULT 0,
    work_day_10 numeric DEFAULT 0,
    ot_pay_10 numeric DEFAULT 0,
    allowance_10 numeric DEFAULT 0,
    bonus_10 numeric DEFAULT 0,
    ot_hour_11 numeric DEFAULT 0,
    work_day_11 numeric DEFAULT 0,
    ot_pay_11 numeric DEFAULT 0,
    allowance_11 numeric DEFAULT 0,
    bonus_11 numeric DEFAULT 0,
    ot_hour_12 numeric DEFAULT 0,
    work_day_12 numeric DEFAULT 0,
    ot_pay_12 numeric DEFAULT 0,
    allowance_12 numeric DEFAULT 0,
    bonus_12 numeric DEFAULT 0,
    ot_hour_13 numeric DEFAULT 0,
    work_day_13 numeric DEFAULT 0,
    ot_pay_13 numeric DEFAULT 0,
    allowance_13 numeric DEFAULT 0,
    bonus_13 numeric DEFAULT 0,
    ot_hour_14 numeric DEFAULT 0,
    work_day_14 numeric DEFAULT 0,
    ot_pay_14 numeric DEFAULT 0,
    allowance_14 numeric DEFAULT 0,
    bonus_14 numeric DEFAULT 0,
    ot_hour_15 numeric DEFAULT 0,
    work_day_15 numeric DEFAULT 0,
    ot_pay_15 numeric DEFAULT 0,
    allowance_15 numeric DEFAULT 0,
    bonus_15 numeric DEFAULT 0,
    ot_hour_16 numeric DEFAULT 0,
    work_day_16 numeric DEFAULT 0,
    ot_pay_16 numeric DEFAULT 0,
    allowance_16 numeric DEFAULT 0,
    bonus_16 numeric DEFAULT 0,
    ot_hour_17 numeric DEFAULT 0,
    work_day_17 numeric DEFAULT 0,
    ot_pay_17 numeric DEFAULT 0,
    allowance_17 numeric DEFAULT 0,
    bonus_17 numeric DEFAULT 0,
    ot_hour_18 numeric DEFAULT 0,
    work_day_18 numeric DEFAULT 0,
    ot_pay_18 numeric DEFAULT 0,
    allowance_18 numeric DEFAULT 0,
    bonus_18 numeric DEFAULT 0,
    ot_hour_19 numeric DEFAULT 0,
    work_day_19 numeric DEFAULT 0,
    ot_pay_19 numeric DEFAULT 0,
    allowance_19 numeric DEFAULT 0,
    bonus_19 numeric DEFAULT 0,
    ot_hour_20 numeric DEFAULT 0,
    work_day_20 numeric DEFAULT 0,
    ot_pay_20 numeric DEFAULT 0,
    allowance_20 numeric DEFAULT 0,
    bonus_20 numeric DEFAULT 0,
    ot_hour_21 numeric DEFAULT 0,
    work_day_21 numeric DEFAULT 0,
    ot_pay_21 numeric DEFAULT 0,
    allowance_21 numeric DEFAULT 0,
    bonus_21 numeric DEFAULT 0,
    ot_hour_22 numeric DEFAULT 0,
    work_day_22 numeric DEFAULT 0,
    ot_pay_22 numeric DEFAULT 0,
    allowance_22 numeric DEFAULT 0,
    bonus_22 numeric DEFAULT 0,
    ot_hour_23 numeric DEFAULT 0,
    work_day_23 numeric DEFAULT 0,
    ot_pay_23 numeric DEFAULT 0,
    allowance_23 numeric DEFAULT 0,
    bonus_23 numeric DEFAULT 0,
    ot_hour_24 numeric DEFAULT 0,
    work_day_24 numeric DEFAULT 0,
    ot_pay_24 numeric DEFAULT 0,
    allowance_24 numeric DEFAULT 0,
    bonus_24 numeric DEFAULT 0,
    ot_hour_25 numeric DEFAULT 0,
    work_day_25 numeric DEFAULT 0,
    ot_pay_25 numeric DEFAULT 0,
    allowance_25 numeric DEFAULT 0,
    bonus_25 numeric DEFAULT 0,
    ot_hour_26 numeric DEFAULT 0,
    work_day_26 numeric DEFAULT 0,
    ot_pay_26 numeric DEFAULT 0,
    allowance_26 numeric DEFAULT 0,
    bonus_26 numeric DEFAULT 0,
    ot_hour_27 numeric DEFAULT 0,
    work_day_27 numeric DEFAULT 0,
    ot_pay_27 numeric DEFAULT 0,
    allowance_27 numeric DEFAULT 0,
    bonus_27 numeric DEFAULT 0,
    ot_hour_28 numeric DEFAULT 0,
    work_day_28 numeric DEFAULT 0,
    ot_pay_28 numeric DEFAULT 0,
    allowance_28 numeric DEFAULT 0,
    bonus_28 numeric DEFAULT 0,
    ot_hour_29 numeric DEFAULT 0,
    work_day_29 numeric DEFAULT 0,
    ot_pay_29 numeric DEFAULT 0,
    allowance_29 numeric DEFAULT 0,
    bonus_29 numeric DEFAULT 0,
    ot_hour_30 numeric DEFAULT 0,
    work_day_30 numeric DEFAULT 0,
    ot_pay_30 numeric DEFAULT 0,
    allowance_30 numeric DEFAULT 0,
    bonus_30 numeric DEFAULT 0,
    ot_hour_31 numeric DEFAULT 0,
    work_day_31 numeric DEFAULT 0,
    ot_pay_31 numeric DEFAULT 0,
    allowance_31 numeric DEFAULT 0,
    bonus_31 numeric DEFAULT 0,
    ot_total_amount numeric DEFAULT 0,
    ot_total_hours numeric DEFAULT 0,
    ot_hours numeric DEFAULT 0,
    actual_income numeric DEFAULT 0,
    total_income numeric DEFAULT 0,
    ot_pay numeric DEFAULT 0,
    personal_income_tax numeric DEFAULT 0,
    insurance numeric DEFAULT 0,
    social_insurance numeric DEFAULT 0,
    health_insurance numeric DEFAULT 0,
    advance_payment numeric DEFAULT 0,
    leave_days numeric DEFAULT 0,
    holiday_days numeric DEFAULT 0,
    absent_days numeric DEFAULT 0,
    payment_amount numeric DEFAULT 0,
    salary_level numeric DEFAULT 0,
    coefficient numeric DEFAULT 0,
    payment_status text,
    payment_method text,
    payment_date text,
    tax_code text,
    bank_name text,
    bank_branch text,
    id_number text,
    issue_date text,
    issue_place text,
    address text,
    dob text,
    gender text,
    contract_type text,
    start_date text,
    end_date text,
    level text,
    role character varying(50) DEFAULT 'VIEWER'::character varying,
    position_code character varying(50),
    mtcv_code text,
    date_of_birth date,
    hire_date date,
    bank_owner_name text,
    bhxh_amount numeric DEFAULT 0,
    bhyt_amount numeric DEFAULT 0,
    bhtn_amount numeric DEFAULT 0,
    tax_amount numeric DEFAULT 0
);


ALTER TABLE public.staff OWNER TO postgres;

--
-- Name: stock_exports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.stock_exports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    export_code text,
    export_date date DEFAULT CURRENT_DATE NOT NULL,
    export_type text DEFAULT 'INTERNAL_B1'::text NOT NULL,
    notes text,
    items jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    total_value numeric(14,2) DEFAULT 0 NOT NULL
);


ALTER TABLE public.stock_exports OWNER TO postgres;

--
-- Name: supplier_debts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.supplier_debts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    supplier_id text,
    po_id text,
    amount numeric DEFAULT 0 NOT NULL,
    paid_amount numeric DEFAULT 0 NOT NULL,
    status text DEFAULT 'UNPAID'::text,
    note text,
    created_at timestamp with time zone DEFAULT now()
);


ALTER TABLE public.supplier_debts OWNER TO postgres;

--
-- Name: supplier_payables; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.supplier_payables (
    payable_id uuid DEFAULT gen_random_uuid() NOT NULL,
    po_id uuid NOT NULL,
    supplier_id text NOT NULL,
    amount numeric(14,2) NOT NULL,
    currency text DEFAULT 'VND'::text NOT NULL,
    status text DEFAULT 'OPEN'::text NOT NULL,
    price_check_status text NOT NULL,
    price_check_details jsonb DEFAULT '[]'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT supplier_payables_amount_check CHECK ((amount >= (0)::numeric)),
    CONSTRAINT supplier_payables_price_check_status_check CHECK ((price_check_status = ANY (ARRAY['VERIFIED'::text, 'NO_CONTRACT'::text, 'HISTORY_VARIANCE'::text]))),
    CONSTRAINT supplier_payables_status_check CHECK ((status = ANY (ARRAY['OPEN'::text, 'PARTIALLY_PAID'::text, 'PAID'::text, 'VOID'::text])))
);


ALTER TABLE public.supplier_payables OWNER TO postgres;

--
-- Name: supplier_payments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.supplier_payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    supplier_id uuid,
    amount numeric DEFAULT 0,
    payment_date date DEFAULT CURRENT_DATE,
    status character varying(50) DEFAULT 'COMPLETED'::character varying,
    note text,
    created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);


ALTER TABLE public.supplier_payments OWNER TO postgres;

--
-- Name: supplier_price_history; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.supplier_price_history (
    id uuid NOT NULL
);


ALTER TABLE public.supplier_price_history OWNER TO postgres;

--
-- Name: supplier_prices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.supplier_prices (
    id uuid NOT NULL,
    supplier_id text,
    ingredient_key text,
    price numeric,
    effective_date date
);


ALTER TABLE public.supplier_prices OWNER TO postgres;

--
-- Name: suppliers; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.suppliers (
    supplier_id text DEFAULT gen_random_uuid() NOT NULL,
    supplier_name text,
    status text,
    phone text,
    email text,
    address text,
    created_at timestamp with time zone DEFAULT now(),
    supplier_group character varying(100),
    payment_terms character varying(100),
    contract_no character varying(50),
    bank_name character varying(100),
    bank_account character varying(50),
    tax_code character varying(50),
    contact_person character varying(150),
    supplier_code character varying(50)
);


ALTER TABLE public.suppliers OWNER TO postgres;

--
-- Name: system_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.system_settings (
    id integer NOT NULL,
    facility_name text,
    address text,
    phone text,
    tax_code text,
    enable_expiry_warning boolean,
    auto_close_shift boolean
);


ALTER TABLE public.system_settings OWNER TO postgres;

--
-- Name: therapeutic_bom_exports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.therapeutic_bom_exports (
    status_request_key uuid NOT NULL,
    batch_id uuid NOT NULL,
    bom_version_id uuid NOT NULL,
    export_id uuid NOT NULL,
    order_ids uuid[] NOT NULL,
    servings integer NOT NULL,
    items jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT therapeutic_bom_exports_servings_check CHECK ((servings > 0))
);


ALTER TABLE public.therapeutic_bom_exports OWNER TO postgres;

--
-- Name: therapeutic_delivery_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.therapeutic_delivery_requests (
    idempotency_key uuid NOT NULL,
    batch_id uuid NOT NULL,
    order_ids uuid[] NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.therapeutic_delivery_requests OWNER TO postgres;

--
-- Name: therapeutic_status_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.therapeutic_status_requests (
    idempotency_key uuid NOT NULL,
    batch_id uuid NOT NULL,
    order_ids uuid[] NOT NULL,
    target_status text NOT NULL,
    created_by uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT therapeutic_status_requests_target_status_check CHECK ((target_status = ANY (ARRAY['PREPARING'::text, 'PACKAGED'::text])))
);


ALTER TABLE public.therapeutic_status_requests OWNER TO postgres;

--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.user_roles (
    id uuid NOT NULL,
    role text DEFAULT 'VIEWER'::text NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT user_roles_role_check CHECK ((role = ANY (ARRAY['ADMIN'::text, 'MANAGER'::text, 'CASHIER'::text, 'CHEF'::text, 'WAREHOUSE'::text, 'KETOAN'::text, 'KHO'::text, 'STAFF'::text])))
);


ALTER TABLE public.user_roles OWNER TO postgres;

--
-- Name: users; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.users (
    id uuid NOT NULL
);


ALTER TABLE public.users OWNER TO postgres;

--
-- Name: view_expiry_alerts; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.view_expiry_alerts AS
 SELECT id,
    name,
    batch_code,
    warehouse,
    qty,
    unit,
    expiry_date,
    (expiry_date - CURRENT_DATE) AS days_left
   FROM public.inventory_batches
  WHERE ((qty > (0)::numeric) AND (expiry_date <= (CURRENT_DATE + '7 days'::interval)))
  ORDER BY expiry_date;


ALTER VIEW public.view_expiry_alerts OWNER TO postgres;

--
-- Name: warehouse_catalog; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.warehouse_catalog (
    code text NOT NULL,
    warehouse_name text NOT NULL,
    CONSTRAINT warehouse_catalog_warehouse_name_check CHECK ((btrim(warehouse_name) <> ''::text))
);


ALTER TABLE public.warehouse_catalog OWNER TO postgres;

--
-- Name: messages; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.messages (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone
)
PARTITION BY RANGE (inserted_at);


ALTER TABLE realtime.messages OWNER TO supabase_realtime_admin;

--
-- Name: messages_2026_11_07; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.messages_2026_11_07 (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone,
    CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL)))
);


ALTER TABLE realtime.messages_2026_11_07 OWNER TO supabase_realtime_admin;

--
-- Name: messages_2026_11_08; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.messages_2026_11_08 (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone,
    CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL)))
);


ALTER TABLE realtime.messages_2026_11_08 OWNER TO supabase_realtime_admin;

--
-- Name: messages_2026_11_09; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.messages_2026_11_09 (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone,
    CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL)))
);


ALTER TABLE realtime.messages_2026_11_09 OWNER TO supabase_realtime_admin;

--
-- Name: messages_2026_11_10; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.messages_2026_11_10 (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone,
    CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL)))
);


ALTER TABLE realtime.messages_2026_11_10 OWNER TO supabase_realtime_admin;

--
-- Name: messages_2026_11_11; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.messages_2026_11_11 (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone,
    CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL)))
);


ALTER TABLE realtime.messages_2026_11_11 OWNER TO supabase_realtime_admin;

--
-- Name: messages_2026_11_12; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.messages_2026_11_12 (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone,
    CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL)))
);


ALTER TABLE realtime.messages_2026_11_12 OWNER TO supabase_realtime_admin;

--
-- Name: messages_2026_11_13; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.messages_2026_11_13 (
    topic text NOT NULL,
    extension text NOT NULL,
    payload jsonb,
    event text,
    private boolean DEFAULT false,
    updated_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    inserted_at timestamp without time zone DEFAULT timezone('utc'::text, clock_timestamp()) NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    binary_payload bytea,
    skip_broadcast boolean DEFAULT false NOT NULL,
    expires_at timestamp without time zone,
    CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL)))
);


ALTER TABLE realtime.messages_2026_11_13 OWNER TO supabase_realtime_admin;

--
-- Name: schema_migrations; Type: TABLE; Schema: realtime; Owner: supabase_admin
--

CREATE TABLE realtime.schema_migrations (
    version bigint NOT NULL,
    inserted_at timestamp(0) without time zone DEFAULT now()
);


ALTER TABLE realtime.schema_migrations OWNER TO supabase_admin;

--
-- Name: subscription; Type: TABLE; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TABLE realtime.subscription (
    id bigint NOT NULL,
    subscription_id uuid NOT NULL,
    entity regclass NOT NULL,
    filters realtime.user_defined_filter[] DEFAULT '{}'::realtime.user_defined_filter[] NOT NULL,
    claims jsonb NOT NULL,
    claims_role regrole GENERATED ALWAYS AS (realtime.to_regrole((claims ->> 'role'::text))) STORED NOT NULL,
    created_at timestamp without time zone DEFAULT timezone('utc'::text, now()) NOT NULL,
    action_filter text DEFAULT '*'::text,
    selected_columns text[],
    CONSTRAINT subscription_action_filter_check CHECK ((action_filter = ANY (ARRAY['*'::text, 'INSERT'::text, 'UPDATE'::text, 'DELETE'::text])))
);


ALTER TABLE realtime.subscription OWNER TO supabase_realtime_admin;

--
-- Name: subscription_id_seq; Type: SEQUENCE; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE realtime.subscription ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME realtime.subscription_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: bucket_lifecycle_states; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.bucket_lifecycle_states (
    bucket_id text NOT NULL,
    generation uuid,
    next_run_at timestamp with time zone,
    claim_id uuid,
    claim_until timestamp with time zone,
    continuation jsonb,
    last_started_at timestamp with time zone,
    last_completed_at timestamp with time zone,
    last_success_at timestamp with time zone,
    last_result jsonb,
    failure_count integer DEFAULT 0 NOT NULL,
    last_error jsonb,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT bucket_lifecycle_continuation_object_check CHECK (((continuation IS NULL) OR (jsonb_typeof(continuation) = 'object'::text))),
    CONSTRAINT bucket_lifecycle_failure_count_check CHECK ((failure_count >= 0)),
    CONSTRAINT bucket_lifecycle_last_result_object_check CHECK (((last_result IS NULL) OR (jsonb_typeof(last_result) = 'object'::text))),
    CONSTRAINT bucket_lifecycle_recovery_due_check CHECK (((next_run_at IS NOT NULL) OR (NOT jsonb_path_exists(COALESCE(continuation, '{}'::jsonb), '$."batch"."inFlight"'::jsonpath))))
);


ALTER TABLE storage.bucket_lifecycle_states OWNER TO supabase_storage_admin;

--
-- Name: buckets; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.buckets (
    id text NOT NULL,
    name text NOT NULL,
    owner uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    public boolean DEFAULT false,
    avif_autodetection boolean DEFAULT false,
    file_size_limit bigint,
    allowed_mime_types text[],
    owner_id text,
    type storage.buckettype DEFAULT 'STANDARD'::storage.buckettype NOT NULL,
    versioning_status text DEFAULT 'DISABLED'::text NOT NULL,
    lifecycle_configuration jsonb,
    lifecycle_configuration_generation uuid,
    CONSTRAINT buckets_lifecycle_configuration_pair_check CHECK (((lifecycle_configuration IS NULL) = (lifecycle_configuration_generation IS NULL))),
    CONSTRAINT buckets_lifecycle_configuration_shape_check CHECK (((lifecycle_configuration IS NULL) OR ((jsonb_typeof(lifecycle_configuration) = 'object'::text) AND (lifecycle_configuration ? 'rules'::text) AND
CASE
    WHEN (jsonb_typeof((lifecycle_configuration -> 'rules'::text)) = 'array'::text) THEN ((jsonb_array_length((lifecycle_configuration -> 'rules'::text)) >= 1) AND (jsonb_array_length((lifecycle_configuration -> 'rules'::text)) <= 1000))
    ELSE false
END))),
    CONSTRAINT buckets_lifecycle_configuration_standard_only_check CHECK (((type = 'STANDARD'::storage.buckettype) OR ((lifecycle_configuration IS NULL) AND (lifecycle_configuration_generation IS NULL)))),
    CONSTRAINT buckets_versioning_standard_only_check CHECK (((type = 'STANDARD'::storage.buckettype) OR (versioning_status = 'DISABLED'::text))),
    CONSTRAINT buckets_versioning_status_check CHECK ((versioning_status = ANY (ARRAY['DISABLED'::text, 'ENABLED'::text, 'SUSPENDED'::text])))
);


ALTER TABLE storage.buckets OWNER TO supabase_storage_admin;

--
-- Name: COLUMN buckets.owner; Type: COMMENT; Schema: storage; Owner: supabase_storage_admin
--

COMMENT ON COLUMN storage.buckets.owner IS 'Field is deprecated, use owner_id instead';


--
-- Name: buckets_analytics; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.buckets_analytics (
    name text NOT NULL,
    type storage.buckettype DEFAULT 'ANALYTICS'::storage.buckettype NOT NULL,
    format text DEFAULT 'ICEBERG'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    deleted_at timestamp with time zone
);


ALTER TABLE storage.buckets_analytics OWNER TO supabase_storage_admin;

--
-- Name: buckets_vectors; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.buckets_vectors (
    id text NOT NULL,
    type storage.buckettype DEFAULT 'VECTOR'::storage.buckettype NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE storage.buckets_vectors OWNER TO supabase_storage_admin;

--
-- Name: lifecycle_abandoned_artifacts; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.lifecycle_abandoned_artifacts (
    bucket_id text NOT NULL,
    key text NOT NULL,
    name text NOT NULL,
    version text,
    attempted_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE storage.lifecycle_abandoned_artifacts OWNER TO supabase_storage_admin;

--
-- Name: migrations; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.migrations (
    id integer NOT NULL,
    name character varying(100) NOT NULL,
    hash character varying(40) NOT NULL,
    executed_at timestamp without time zone DEFAULT CURRENT_TIMESTAMP
);


ALTER TABLE storage.migrations OWNER TO supabase_storage_admin;

--
-- Name: objects; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.objects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    bucket_id text,
    name text,
    owner uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    last_accessed_at timestamp with time zone DEFAULT now(),
    metadata jsonb,
    path_tokens text[] GENERATED ALWAYS AS (string_to_array(name, '/'::text)) STORED,
    version text,
    owner_id text,
    user_metadata jsonb,
    archived_at timestamp with time zone,
    is_delete_marker boolean DEFAULT false NOT NULL,
    is_versioned boolean DEFAULT false NOT NULL
);


ALTER TABLE storage.objects OWNER TO supabase_storage_admin;

--
-- Name: COLUMN objects.owner; Type: COMMENT; Schema: storage; Owner: supabase_storage_admin
--

COMMENT ON COLUMN storage.objects.owner IS 'Field is deprecated, use owner_id instead';


--
-- Name: s3_multipart_uploads; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.s3_multipart_uploads (
    id text NOT NULL,
    in_progress_size bigint DEFAULT 0 NOT NULL,
    upload_signature text NOT NULL,
    bucket_id text NOT NULL,
    key text NOT NULL COLLATE pg_catalog."C",
    version text NOT NULL,
    owner_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    user_metadata jsonb,
    metadata jsonb
);


ALTER TABLE storage.s3_multipart_uploads OWNER TO supabase_storage_admin;

--
-- Name: s3_multipart_uploads_parts; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.s3_multipart_uploads_parts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    upload_id text NOT NULL,
    size bigint DEFAULT 0 NOT NULL,
    part_number integer NOT NULL,
    bucket_id text NOT NULL,
    key text NOT NULL COLLATE pg_catalog."C",
    etag text NOT NULL,
    owner_id text,
    version text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE storage.s3_multipart_uploads_parts OWNER TO supabase_storage_admin;

--
-- Name: vector_indexes; Type: TABLE; Schema: storage; Owner: supabase_storage_admin
--

CREATE TABLE storage.vector_indexes (
    id text DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL COLLATE pg_catalog."C",
    bucket_id text NOT NULL,
    data_type text NOT NULL,
    dimension integer NOT NULL,
    distance_metric text NOT NULL,
    metadata_configuration jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE storage.vector_indexes OWNER TO supabase_storage_admin;

--
-- Name: schema_migrations; Type: TABLE; Schema: supabase_migrations; Owner: postgres
--

CREATE TABLE supabase_migrations.schema_migrations (
    version text NOT NULL,
    statements text[],
    name text
);


ALTER TABLE supabase_migrations.schema_migrations OWNER TO postgres;

--
-- Name: messages_2026_11_07; Type: TABLE ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages ATTACH PARTITION realtime.messages_2026_11_07 FOR VALUES FROM ('2026-11-07 00:00:00') TO ('2026-11-08 00:00:00');


--
-- Name: messages_2026_11_08; Type: TABLE ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages ATTACH PARTITION realtime.messages_2026_11_08 FOR VALUES FROM ('2026-11-08 00:00:00') TO ('2026-11-09 00:00:00');


--
-- Name: messages_2026_11_09; Type: TABLE ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages ATTACH PARTITION realtime.messages_2026_11_09 FOR VALUES FROM ('2026-11-09 00:00:00') TO ('2026-11-10 00:00:00');


--
-- Name: messages_2026_11_10; Type: TABLE ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages ATTACH PARTITION realtime.messages_2026_11_10 FOR VALUES FROM ('2026-11-10 00:00:00') TO ('2026-11-11 00:00:00');


--
-- Name: messages_2026_11_11; Type: TABLE ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages ATTACH PARTITION realtime.messages_2026_11_11 FOR VALUES FROM ('2026-11-11 00:00:00') TO ('2026-11-12 00:00:00');


--
-- Name: messages_2026_11_12; Type: TABLE ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages ATTACH PARTITION realtime.messages_2026_11_12 FOR VALUES FROM ('2026-11-12 00:00:00') TO ('2026-11-13 00:00:00');


--
-- Name: messages_2026_11_13; Type: TABLE ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages ATTACH PARTITION realtime.messages_2026_11_13 FOR VALUES FROM ('2026-11-13 00:00:00') TO ('2026-11-14 00:00:00');


--
-- Name: refresh_tokens id; Type: DEFAULT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.refresh_tokens ALTER COLUMN id SET DEFAULT nextval('auth.refresh_tokens_id_seq'::regclass);


--
-- Name: mfa_amr_claims amr_id_pk; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT amr_id_pk PRIMARY KEY (id);


--
-- Name: audit_log_entries audit_log_entries_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.audit_log_entries
    ADD CONSTRAINT audit_log_entries_pkey PRIMARY KEY (id);


--
-- Name: custom_oauth_providers custom_oauth_providers_identifier_key; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.custom_oauth_providers
    ADD CONSTRAINT custom_oauth_providers_identifier_key UNIQUE (identifier);


--
-- Name: custom_oauth_providers custom_oauth_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.custom_oauth_providers
    ADD CONSTRAINT custom_oauth_providers_pkey PRIMARY KEY (id);


--
-- Name: flow_state flow_state_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.flow_state
    ADD CONSTRAINT flow_state_pkey PRIMARY KEY (id);


--
-- Name: identities identities_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_pkey PRIMARY KEY (id);


--
-- Name: identities identities_provider_id_provider_unique; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_provider_id_provider_unique UNIQUE (provider_id, provider);


--
-- Name: instances instances_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.instances
    ADD CONSTRAINT instances_pkey PRIMARY KEY (id);


--
-- Name: mfa_amr_claims mfa_amr_claims_session_id_authentication_method_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT mfa_amr_claims_session_id_authentication_method_pkey UNIQUE (session_id, authentication_method);


--
-- Name: mfa_challenges mfa_challenges_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_challenges
    ADD CONSTRAINT mfa_challenges_pkey PRIMARY KEY (id);


--
-- Name: mfa_factors mfa_factors_last_challenged_at_key; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_last_challenged_at_key UNIQUE (last_challenged_at);


--
-- Name: mfa_factors mfa_factors_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_pkey PRIMARY KEY (id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_mfa_factor_id_key; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_mfa_factor_id_key UNIQUE (mfa_factor_id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_pkey PRIMARY KEY (id);


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_user_id_key; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_user_id_key UNIQUE (user_id);


--
-- Name: mfa_recovery_codes mfa_recovery_codes_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_recovery_codes
    ADD CONSTRAINT mfa_recovery_codes_pkey PRIMARY KEY (id);


--
-- Name: oauth_authorizations oauth_authorizations_authorization_code_key; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_authorization_code_key UNIQUE (authorization_code);


--
-- Name: oauth_authorizations oauth_authorizations_authorization_id_key; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_authorization_id_key UNIQUE (authorization_id);


--
-- Name: oauth_authorizations oauth_authorizations_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_pkey PRIMARY KEY (id);


--
-- Name: oauth_client_states oauth_client_states_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_client_states
    ADD CONSTRAINT oauth_client_states_pkey PRIMARY KEY (id);


--
-- Name: oauth_clients oauth_clients_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_clients
    ADD CONSTRAINT oauth_clients_pkey PRIMARY KEY (id);


--
-- Name: oauth_consents oauth_consents_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_pkey PRIMARY KEY (id);


--
-- Name: oauth_consents oauth_consents_user_client_unique; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_user_client_unique UNIQUE (user_id, client_id);


--
-- Name: one_time_tokens one_time_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.one_time_tokens
    ADD CONSTRAINT one_time_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_pkey PRIMARY KEY (id);


--
-- Name: refresh_tokens refresh_tokens_token_unique; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_token_unique UNIQUE (token);


--
-- Name: saml_providers saml_providers_entity_id_key; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_entity_id_key UNIQUE (entity_id);


--
-- Name: saml_providers saml_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_pkey PRIMARY KEY (id);


--
-- Name: saml_relay_states saml_relay_states_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: scim_tokens scim_tokens_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.scim_tokens
    ADD CONSTRAINT scim_tokens_pkey PRIMARY KEY (id);


--
-- Name: scim_users scim_users_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_pkey PRIMARY KEY (id);


--
-- Name: sessions sessions_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_pkey PRIMARY KEY (id);


--
-- Name: sso_domains sso_domains_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.sso_domains
    ADD CONSTRAINT sso_domains_pkey PRIMARY KEY (id);


--
-- Name: sso_providers sso_providers_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.sso_providers
    ADD CONSTRAINT sso_providers_pkey PRIMARY KEY (id);


--
-- Name: users users_phone_key; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.users
    ADD CONSTRAINT users_phone_key UNIQUE (phone);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: webauthn_challenges webauthn_challenges_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.webauthn_challenges
    ADD CONSTRAINT webauthn_challenges_pkey PRIMARY KEY (id);


--
-- Name: webauthn_credentials webauthn_credentials_pkey; Type: CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.webauthn_credentials
    ADD CONSTRAINT webauthn_credentials_pkey PRIMARY KEY (id);


--
-- Name: accounting_locks accounting_locks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accounting_locks
    ADD CONSTRAINT accounting_locks_pkey PRIMARY KEY (id);


--
-- Name: accounting_periods accounting_periods_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.accounting_periods
    ADD CONSTRAINT accounting_periods_pkey PRIMARY KEY (id);


--
-- Name: audit_logs_default audit_logs_default_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs_default
    ADD CONSTRAINT audit_logs_default_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: branches branches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.branches
    ADD CONSTRAINT branches_pkey PRIMARY KEY (id);


--
-- Name: ccp_soft_gate_overrides ccp_soft_gate_overrides_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ccp_soft_gate_overrides
    ADD CONSTRAINT ccp_soft_gate_overrides_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: ccp_soft_gate_overrides ccp_soft_gate_overrides_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ccp_soft_gate_overrides
    ADD CONSTRAINT ccp_soft_gate_overrides_pkey PRIMARY KEY (override_id);


--
-- Name: confidential_supplier_contracts confidential_supplier_contracts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.confidential_supplier_contracts
    ADD CONSTRAINT confidential_supplier_contracts_pkey PRIMARY KEY (contract_id);


--
-- Name: daily_operating_costs daily_operating_costs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.daily_operating_costs
    ADD CONSTRAINT daily_operating_costs_pkey PRIMARY KEY (id);


--
-- Name: dish_bom_items dish_bom_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_items
    ADD CONSTRAINT dish_bom_items_pkey PRIMARY KEY (bom_version_id, ingredient_id);


--
-- Name: dish_bom_versions dish_bom_versions_approval_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_versions
    ADD CONSTRAINT dish_bom_versions_approval_key_key UNIQUE (approval_key);


--
-- Name: dish_bom_versions dish_bom_versions_create_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_versions
    ADD CONSTRAINT dish_bom_versions_create_key_key UNIQUE (create_key);


--
-- Name: dish_bom_versions dish_bom_versions_dish_id_version_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_versions
    ADD CONSTRAINT dish_bom_versions_dish_id_version_key UNIQUE (dish_id, version);


--
-- Name: dish_bom_versions dish_bom_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_versions
    ADD CONSTRAINT dish_bom_versions_pkey PRIMARY KEY (id);


--
-- Name: dishes dishes_dish_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dishes
    ADD CONSTRAINT dishes_dish_id_key UNIQUE (dish_id);


--
-- Name: dishes dishes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dishes
    ADD CONSTRAINT dishes_pkey PRIMARY KEY (id);


--
-- Name: document_folders document_folders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_folders
    ADD CONSTRAINT document_folders_pkey PRIMARY KEY (id);


--
-- Name: document_lines document_lines_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_lines
    ADD CONSTRAINT document_lines_pkey PRIMARY KEY (id);


--
-- Name: document_metadata document_metadata_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_metadata
    ADD CONSTRAINT document_metadata_pkey PRIMARY KEY (id);


--
-- Name: document_sequences document_sequences_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_sequences
    ADD CONSTRAINT document_sequences_pkey PRIMARY KEY (id);


--
-- Name: documents documents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.documents
    ADD CONSTRAINT documents_pkey PRIMARY KEY (id);


--
-- Name: fefo_export_allocations fefo_export_allocations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fefo_export_allocations
    ADD CONSTRAINT fefo_export_allocations_pkey PRIMARY KEY (export_id, batch_id);


--
-- Name: fefo_export_requests fefo_export_requests_export_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fefo_export_requests
    ADD CONSTRAINT fefo_export_requests_export_id_key UNIQUE (export_id);


--
-- Name: fefo_export_requests fefo_export_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fefo_export_requests
    ADD CONSTRAINT fefo_export_requests_pkey PRIMARY KEY (idempotency_key);


--
-- Name: hnm_aidet_evaluations hnm_aidet_evaluations_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_aidet_evaluations
    ADD CONSTRAINT hnm_aidet_evaluations_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_aidet_evaluations hnm_aidet_evaluations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_aidet_evaluations
    ADD CONSTRAINT hnm_aidet_evaluations_pkey PRIMARY KEY (id);


--
-- Name: hnm_approval_requests hnm_approval_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_approval_requests
    ADD CONSTRAINT hnm_approval_requests_pkey PRIMARY KEY (id);


--
-- Name: hnm_approval_requests hnm_approval_requests_request_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_approval_requests
    ADD CONSTRAINT hnm_approval_requests_request_code_key UNIQUE (request_code);


--
-- Name: hnm_audit_logs hnm_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_audit_logs
    ADD CONSTRAINT hnm_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: hnm_candidates hnm_candidates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_candidates
    ADD CONSTRAINT hnm_candidates_pkey PRIMARY KEY (id);


--
-- Name: hnm_canteen_milestones hnm_canteen_milestones_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_canteen_milestones
    ADD CONSTRAINT hnm_canteen_milestones_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_canteen_milestones hnm_canteen_milestones_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_canteen_milestones
    ADD CONSTRAINT hnm_canteen_milestones_pkey PRIMARY KEY (id);


--
-- Name: hnm_canteen_milestones hnm_canteen_milestones_shift_date_milestone_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_canteen_milestones
    ADD CONSTRAINT hnm_canteen_milestones_shift_date_milestone_key UNIQUE (shift_date, milestone);


--
-- Name: hnm_canteen_pos_reconciliations hnm_canteen_pos_reconciliations_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_canteen_pos_reconciliations
    ADD CONSTRAINT hnm_canteen_pos_reconciliations_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_canteen_pos_reconciliations hnm_canteen_pos_reconciliations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_canteen_pos_reconciliations
    ADD CONSTRAINT hnm_canteen_pos_reconciliations_pkey PRIMARY KEY (id);


--
-- Name: hnm_canteen_shifts hnm_canteen_shifts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_canteen_shifts
    ADD CONSTRAINT hnm_canteen_shifts_pkey PRIMARY KEY (id);


--
-- Name: hnm_ccp_logs hnm_ccp_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_ccp_logs
    ADD CONSTRAINT hnm_ccp_logs_pkey PRIMARY KEY (id);


--
-- Name: hnm_contract_addenda hnm_contract_addenda_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_contract_addenda
    ADD CONSTRAINT hnm_contract_addenda_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_contract_addenda hnm_contract_addenda_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_contract_addenda
    ADD CONSTRAINT hnm_contract_addenda_pkey PRIMARY KEY (id);


--
-- Name: hnm_contracts hnm_contracts_contract_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_contracts
    ADD CONSTRAINT hnm_contracts_contract_code_key UNIQUE (contract_code);


--
-- Name: hnm_contracts hnm_contracts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_contracts
    ADD CONSTRAINT hnm_contracts_pkey PRIMARY KEY (id);


--
-- Name: hnm_correspondences hnm_correspondences_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_correspondences
    ADD CONSTRAINT hnm_correspondences_pkey PRIMARY KEY (id);


--
-- Name: hnm_csat_actions hnm_csat_actions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_actions
    ADD CONSTRAINT hnm_csat_actions_pkey PRIMARY KEY (survey_id);


--
-- Name: hnm_csat_corrections hnm_csat_corrections_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_corrections
    ADD CONSTRAINT hnm_csat_corrections_pkey PRIMARY KEY (idempotency_key);


--
-- Name: hnm_csat_surveys hnm_csat_surveys_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_surveys
    ADD CONSTRAINT hnm_csat_surveys_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_csat_surveys hnm_csat_surveys_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_surveys
    ADD CONSTRAINT hnm_csat_surveys_pkey PRIMARY KEY (id);


--
-- Name: hnm_daily_menus hnm_daily_menus_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_daily_menus
    ADD CONSTRAINT hnm_daily_menus_pkey PRIMARY KEY (id);


--
-- Name: hnm_departments hnm_departments_department_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_departments
    ADD CONSTRAINT hnm_departments_department_code_key UNIQUE (department_code);


--
-- Name: hnm_departments hnm_departments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_departments
    ADD CONSTRAINT hnm_departments_pkey PRIMARY KEY (id);


--
-- Name: hnm_diets hnm_diets_diet_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_diets
    ADD CONSTRAINT hnm_diets_diet_code_key UNIQUE (diet_code);


--
-- Name: hnm_diets hnm_diets_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_diets
    ADD CONSTRAINT hnm_diets_pkey PRIMARY KEY (id);


--
-- Name: hnm_dish_bom hnm_dish_bom_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_dish_bom
    ADD CONSTRAINT hnm_dish_bom_pkey PRIMARY KEY (id);


--
-- Name: hnm_dish_boms hnm_dish_boms_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_dish_boms
    ADD CONSTRAINT hnm_dish_boms_pkey PRIMARY KEY (id);


--
-- Name: hnm_dishes hnm_dishes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_dishes
    ADD CONSTRAINT hnm_dishes_pkey PRIMARY KEY (id);


--
-- Name: hnm_distribution_history hnm_distribution_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_distribution_history
    ADD CONSTRAINT hnm_distribution_history_pkey PRIMARY KEY (id);


--
-- Name: hnm_distribution_logs hnm_distribution_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_distribution_logs
    ADD CONSTRAINT hnm_distribution_logs_pkey PRIMARY KEY (id);


--
-- Name: hnm_documents_repository hnm_documents_repository_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_documents_repository
    ADD CONSTRAINT hnm_documents_repository_pkey PRIMARY KEY (id);


--
-- Name: hnm_food_cost_actions hnm_food_cost_actions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_actions
    ADD CONSTRAINT hnm_food_cost_actions_pkey PRIMARY KEY (report_id);


--
-- Name: hnm_food_cost_rca_submissions hnm_food_cost_rca_submissions_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_rca_submissions
    ADD CONSTRAINT hnm_food_cost_rca_submissions_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_food_cost_rca_submissions hnm_food_cost_rca_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_rca_submissions
    ADD CONSTRAINT hnm_food_cost_rca_submissions_pkey PRIMARY KEY (id);


--
-- Name: hnm_food_cost_rca_submissions hnm_food_cost_rca_submissions_report_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_rca_submissions
    ADD CONSTRAINT hnm_food_cost_rca_submissions_report_id_key UNIQUE (report_id);


--
-- Name: hnm_food_cost_reports hnm_food_cost_reports_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_reports
    ADD CONSTRAINT hnm_food_cost_reports_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_food_cost_reports hnm_food_cost_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_reports
    ADD CONSTRAINT hnm_food_cost_reports_pkey PRIMARY KEY (id);


--
-- Name: hnm_food_safety_alerts hnm_food_safety_alerts_incident_id_recipient_role_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_alerts
    ADD CONSTRAINT hnm_food_safety_alerts_incident_id_recipient_role_key UNIQUE (incident_id, recipient_role);


--
-- Name: hnm_food_safety_alerts hnm_food_safety_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_alerts
    ADD CONSTRAINT hnm_food_safety_alerts_pkey PRIMARY KEY (id);


--
-- Name: hnm_food_safety_incident_updates hnm_food_safety_incident_updates_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incident_updates
    ADD CONSTRAINT hnm_food_safety_incident_updates_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_food_safety_incident_updates hnm_food_safety_incident_updates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incident_updates
    ADD CONSTRAINT hnm_food_safety_incident_updates_pkey PRIMARY KEY (id);


--
-- Name: hnm_food_safety_incidents hnm_food_safety_incidents_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incidents
    ADD CONSTRAINT hnm_food_safety_incidents_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_food_safety_incidents hnm_food_safety_incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incidents
    ADD CONSTRAINT hnm_food_safety_incidents_pkey PRIMARY KEY (id);


--
-- Name: hnm_food_safety_logs hnm_food_safety_logs_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_logs
    ADD CONSTRAINT hnm_food_safety_logs_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_food_safety_logs hnm_food_safety_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_logs
    ADD CONSTRAINT hnm_food_safety_logs_pkey PRIMARY KEY (id);


--
-- Name: hnm_incidents hnm_incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_incidents
    ADD CONSTRAINT hnm_incidents_pkey PRIMARY KEY (id);


--
-- Name: hnm_inventory_transactions hnm_inventory_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_inventory_transactions
    ADD CONSTRAINT hnm_inventory_transactions_pkey PRIMARY KEY (id);


--
-- Name: hnm_management_report_changes hnm_management_report_changes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_management_report_changes
    ADD CONSTRAINT hnm_management_report_changes_pkey PRIMARY KEY (idempotency_key);


--
-- Name: hnm_management_reports hnm_management_reports_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_management_reports
    ADD CONSTRAINT hnm_management_reports_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_management_reports hnm_management_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_management_reports
    ADD CONSTRAINT hnm_management_reports_pkey PRIMARY KEY (id);


--
-- Name: hnm_meal_distributions hnm_meal_distributions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_meal_distributions
    ADD CONSTRAINT hnm_meal_distributions_pkey PRIMARY KEY (id);


--
-- Name: hnm_menu_items hnm_menu_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_menu_items
    ADD CONSTRAINT hnm_menu_items_pkey PRIMARY KEY (id);


--
-- Name: hnm_menus hnm_menus_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_menus
    ADD CONSTRAINT hnm_menus_pkey PRIMARY KEY (id);


--
-- Name: hnm_payroll hnm_payroll_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_payroll
    ADD CONSTRAINT hnm_payroll_pkey PRIMARY KEY (id);


--
-- Name: hnm_payrolls hnm_payrolls_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_payrolls
    ADD CONSTRAINT hnm_payrolls_pkey PRIMARY KEY (id);


--
-- Name: hnm_pos_device_credentials hnm_pos_device_credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_pos_device_credentials
    ADD CONSTRAINT hnm_pos_device_credentials_pkey PRIMARY KEY (device_id);


--
-- Name: hnm_pos_device_sync_status hnm_pos_device_sync_status_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_pos_device_sync_status
    ADD CONSTRAINT hnm_pos_device_sync_status_pkey PRIMARY KEY (shift_date, device_id);


--
-- Name: hnm_pos_devices hnm_pos_devices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_pos_devices
    ADD CONSTRAINT hnm_pos_devices_pkey PRIMARY KEY (id);


--
-- Name: hnm_pos_orders hnm_pos_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_pos_orders
    ADD CONSTRAINT hnm_pos_orders_pkey PRIMARY KEY (id);


--
-- Name: hnm_products hnm_products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_products
    ADD CONSTRAINT hnm_products_pkey PRIMARY KEY (id);


--
-- Name: hnm_products hnm_products_product_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_products
    ADD CONSTRAINT hnm_products_product_code_key UNIQUE (product_code);


--
-- Name: hnm_recruitment_campaigns hnm_recruitment_campaigns_campaign_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_recruitment_campaigns
    ADD CONSTRAINT hnm_recruitment_campaigns_campaign_code_key UNIQUE (campaign_code);


--
-- Name: hnm_recruitment_campaigns hnm_recruitment_campaigns_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_recruitment_campaigns
    ADD CONSTRAINT hnm_recruitment_campaigns_pkey PRIMARY KEY (id);


--
-- Name: hnm_salary_scales hnm_salary_scales_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_salary_scales
    ADD CONSTRAINT hnm_salary_scales_pkey PRIMARY KEY (id);


--
-- Name: hnm_sop_assessments hnm_sop_assessments_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_sop_assessments
    ADD CONSTRAINT hnm_sop_assessments_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_sop_assessments hnm_sop_assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_sop_assessments
    ADD CONSTRAINT hnm_sop_assessments_pkey PRIMARY KEY (id);


--
-- Name: hnm_sop_provisional_approvals hnm_sop_provisional_approvals_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_sop_provisional_approvals
    ADD CONSTRAINT hnm_sop_provisional_approvals_pkey PRIMARY KEY (assessment_id);


--
-- Name: hnm_staff_profiles hnm_staff_profiles_employee_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_staff_profiles
    ADD CONSTRAINT hnm_staff_profiles_employee_code_key UNIQUE (employee_code);


--
-- Name: hnm_staff_profiles hnm_staff_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_staff_profiles
    ADD CONSTRAINT hnm_staff_profiles_pkey PRIMARY KEY (id);


--
-- Name: hnm_staffs hnm_staffs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_staffs
    ADD CONSTRAINT hnm_staffs_pkey PRIMARY KEY (id);


--
-- Name: hnm_stocktake_audit_logs hnm_stocktake_audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_audit_logs
    ADD CONSTRAINT hnm_stocktake_audit_logs_pkey PRIMARY KEY (id);


--
-- Name: hnm_stocktake_lines hnm_stocktake_lines_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_lines
    ADD CONSTRAINT hnm_stocktake_lines_pkey PRIMARY KEY (id);


--
-- Name: hnm_stocktake_lines hnm_stocktake_lines_session_id_batch_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_lines
    ADD CONSTRAINT hnm_stocktake_lines_session_id_batch_id_key UNIQUE (session_id, batch_id);


--
-- Name: hnm_stocktake_sessions hnm_stocktake_sessions_approval_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_sessions
    ADD CONSTRAINT hnm_stocktake_sessions_approval_idempotency_key_key UNIQUE (approval_idempotency_key);


--
-- Name: hnm_stocktake_sessions hnm_stocktake_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_sessions
    ADD CONSTRAINT hnm_stocktake_sessions_pkey PRIMARY KEY (id);


--
-- Name: hnm_stocktake_sessions hnm_stocktake_sessions_stocktake_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_sessions
    ADD CONSTRAINT hnm_stocktake_sessions_stocktake_code_key UNIQUE (stocktake_code);


--
-- Name: hnm_storage_checks hnm_storage_checks_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_checks
    ADD CONSTRAINT hnm_storage_checks_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_storage_checks hnm_storage_checks_location_check_date_shift_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_checks
    ADD CONSTRAINT hnm_storage_checks_location_check_date_shift_key UNIQUE (location, check_date, shift);


--
-- Name: hnm_storage_checks hnm_storage_checks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_checks
    ADD CONSTRAINT hnm_storage_checks_pkey PRIMARY KEY (id);


--
-- Name: hnm_storage_incident_assignments hnm_storage_incident_assignments_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_incident_assignments
    ADD CONSTRAINT hnm_storage_incident_assignments_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_storage_incident_assignments hnm_storage_incident_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_incident_assignments
    ADD CONSTRAINT hnm_storage_incident_assignments_pkey PRIMARY KEY (id);


--
-- Name: hnm_storage_incidents hnm_storage_incidents_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_incidents
    ADD CONSTRAINT hnm_storage_incidents_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_storage_incidents hnm_storage_incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_incidents
    ADD CONSTRAINT hnm_storage_incidents_pkey PRIMARY KEY (id);


--
-- Name: hnm_supplier_assessments hnm_supplier_assessments_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_assessments
    ADD CONSTRAINT hnm_supplier_assessments_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_supplier_assessments hnm_supplier_assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_assessments
    ADD CONSTRAINT hnm_supplier_assessments_pkey PRIMARY KEY (id);


--
-- Name: hnm_supplier_ncr hnm_supplier_ncr_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_ncr
    ADD CONSTRAINT hnm_supplier_ncr_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_supplier_ncr hnm_supplier_ncr_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_ncr
    ADD CONSTRAINT hnm_supplier_ncr_pkey PRIMARY KEY (id);


--
-- Name: hnm_supplier_ncr hnm_supplier_ncr_supplier_id_report_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_ncr
    ADD CONSTRAINT hnm_supplier_ncr_supplier_id_report_code_key UNIQUE (supplier_id, report_code);


--
-- Name: hnm_supplier_price_positions hnm_supplier_price_positions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_price_positions
    ADD CONSTRAINT hnm_supplier_price_positions_pkey PRIMARY KEY (user_id);


--
-- Name: hnm_surveys hnm_surveys_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_surveys
    ADD CONSTRAINT hnm_surveys_pkey PRIMARY KEY (id);


--
-- Name: hnm_therapeutic_orders hnm_therapeutic_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_therapeutic_orders
    ADD CONSTRAINT hnm_therapeutic_orders_pkey PRIMARY KEY (id);


--
-- Name: hnm_three_step_inspections hnm_three_step_inspections_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_three_step_inspections
    ADD CONSTRAINT hnm_three_step_inspections_pkey PRIMARY KEY (id);


--
-- Name: hnm_training_catalog_changes hnm_training_catalog_changes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_training_catalog_changes
    ADD CONSTRAINT hnm_training_catalog_changes_pkey PRIMARY KEY (idempotency_key);


--
-- Name: hnm_training_catalog hnm_training_catalog_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_training_catalog
    ADD CONSTRAINT hnm_training_catalog_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_training_catalog hnm_training_catalog_kind_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_training_catalog
    ADD CONSTRAINT hnm_training_catalog_kind_code_key UNIQUE (kind, code);


--
-- Name: hnm_training_catalog hnm_training_catalog_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_training_catalog
    ADD CONSTRAINT hnm_training_catalog_pkey PRIMARY KEY (id);


--
-- Name: hnm_violations hnm_violations_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_violations
    ADD CONSTRAINT hnm_violations_pkey PRIMARY KEY (id);


--
-- Name: hnm_visual_a1_scores hnm_visual_a1_scores_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_a1_scores
    ADD CONSTRAINT hnm_visual_a1_scores_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_visual_a1_scores hnm_visual_a1_scores_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_a1_scores
    ADD CONSTRAINT hnm_visual_a1_scores_pkey PRIMARY KEY (id);


--
-- Name: hnm_visual_quiz_attempts hnm_visual_quiz_attempts_idempotency_key_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_quiz_attempts
    ADD CONSTRAINT hnm_visual_quiz_attempts_idempotency_key_key UNIQUE (idempotency_key);


--
-- Name: hnm_visual_quiz_attempts hnm_visual_quiz_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_quiz_attempts
    ADD CONSTRAINT hnm_visual_quiz_attempts_pkey PRIMARY KEY (id);


--
-- Name: hnm_visual_quiz_changes hnm_visual_quiz_changes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_quiz_changes
    ADD CONSTRAINT hnm_visual_quiz_changes_pkey PRIMARY KEY (idempotency_key);


--
-- Name: hnm_visual_quiz_questions hnm_visual_quiz_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_quiz_questions
    ADD CONSTRAINT hnm_visual_quiz_questions_pkey PRIMARY KEY (id);


--
-- Name: hnm_waste_archive_log hnm_waste_archive_log_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_waste_archive_log
    ADD CONSTRAINT hnm_waste_archive_log_pkey PRIMARY KEY (waste_id);


--
-- Name: hnm_waste_revisions hnm_waste_revisions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_waste_revisions
    ADD CONSTRAINT hnm_waste_revisions_pkey PRIMARY KEY (idempotency_key);


--
-- Name: ingredient_receipt_requests ingredient_receipt_requests_batch_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ingredient_receipt_requests
    ADD CONSTRAINT ingredient_receipt_requests_batch_id_key UNIQUE (batch_id);


--
-- Name: ingredient_receipt_requests ingredient_receipt_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ingredient_receipt_requests
    ADD CONSTRAINT ingredient_receipt_requests_pkey PRIMARY KEY (idempotency_key);


--
-- Name: ingredients ingredients_ingredient_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ingredients
    ADD CONSTRAINT ingredients_ingredient_code_key UNIQUE (ingredient_code);


--
-- Name: ingredients ingredients_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ingredients
    ADD CONSTRAINT ingredients_pkey PRIMARY KEY (ingredient_id);


--
-- Name: inventory_batches inventory_batches_batch_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_batches
    ADD CONSTRAINT inventory_batches_batch_code_key UNIQUE (batch_code);


--
-- Name: inventory_batches inventory_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_batches
    ADD CONSTRAINT inventory_batches_pkey PRIMARY KEY (id);


--
-- Name: outbox_events outbox_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.outbox_events
    ADD CONSTRAINT outbox_events_pkey PRIMARY KEY (id);


--
-- Name: production_batches production_batches_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.production_batches
    ADD CONSTRAINT production_batches_pkey PRIMARY KEY (batch_id);


--
-- Name: products products_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_pkey PRIMARY KEY (id);


--
-- Name: products products_product_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_product_id_key UNIQUE (product_id);


--
-- Name: products products_sku_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.products
    ADD CONSTRAINT products_sku_key UNIQUE (sku);


--
-- Name: purchase_order_details purchase_order_details_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_order_details
    ADD CONSTRAINT purchase_order_details_pkey PRIMARY KEY (id);


--
-- Name: purchase_order_items purchase_order_items_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT purchase_order_items_pkey PRIMARY KEY (id);


--
-- Name: purchase_orders purchase_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT purchase_orders_pkey PRIMARY KEY (po_id);


--
-- Name: role_permissions role_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_pkey PRIMARY KEY (id);


--
-- Name: role_permissions role_permissions_role_module_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.role_permissions
    ADD CONSTRAINT role_permissions_role_module_key UNIQUE (role, module);


--
-- Name: sabl_delivery_actions sabl_delivery_actions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_actions
    ADD CONSTRAINT sabl_delivery_actions_pkey PRIMARY KEY (idempotency_key);


--
-- Name: sabl_delivery_incidents sabl_delivery_incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_incidents
    ADD CONSTRAINT sabl_delivery_incidents_pkey PRIMARY KEY (id);


--
-- Name: sabl_delivery_records sabl_delivery_records_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_records
    ADD CONSTRAINT sabl_delivery_records_pkey PRIMARY KEY (order_id);


--
-- Name: sabl_delivery_records sabl_dispatch_temp_finite; Type: CHECK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE public.sabl_delivery_records
    ADD CONSTRAINT sabl_dispatch_temp_finite CHECK (((dispatch_temp)::text <> ALL (ARRAY['NaN'::text, 'Infinity'::text, '-Infinity'::text]))) NOT VALID;


--
-- Name: sabl_delivery_records sabl_handoff_temp_finite; Type: CHECK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE public.sabl_delivery_records
    ADD CONSTRAINT sabl_handoff_temp_finite CHECK (((handoff_temp IS NULL) OR ((handoff_temp)::text <> ALL (ARRAY['NaN'::text, 'Infinity'::text, '-Infinity'::text])))) NOT VALID;


--
-- Name: sales_transactions sales_transactions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sales_transactions
    ADD CONSTRAINT sales_transactions_pkey PRIMARY KEY (id);


--
-- Name: sales_transactions sales_transactions_transaction_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sales_transactions
    ADD CONSTRAINT sales_transactions_transaction_code_key UNIQUE (transaction_code);


--
-- Name: settings settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.settings
    ADD CONSTRAINT settings_pkey PRIMARY KEY (key);


--
-- Name: shifts shifts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shifts
    ADD CONSTRAINT shifts_pkey PRIMARY KEY (shift_id);


--
-- Name: staff staff_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_pkey PRIMARY KEY (id);


--
-- Name: staff staff_staff_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.staff
    ADD CONSTRAINT staff_staff_code_key UNIQUE (staff_code);


--
-- Name: stock_exports stock_exports_export_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_exports
    ADD CONSTRAINT stock_exports_export_code_key UNIQUE (export_code);


--
-- Name: stock_exports stock_exports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_exports
    ADD CONSTRAINT stock_exports_pkey PRIMARY KEY (id);


--
-- Name: supplier_debts supplier_debts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.supplier_debts
    ADD CONSTRAINT supplier_debts_pkey PRIMARY KEY (id);


--
-- Name: supplier_payables supplier_payables_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.supplier_payables
    ADD CONSTRAINT supplier_payables_pkey PRIMARY KEY (payable_id);


--
-- Name: supplier_payables supplier_payables_po_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.supplier_payables
    ADD CONSTRAINT supplier_payables_po_id_key UNIQUE (po_id);


--
-- Name: supplier_payments supplier_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.supplier_payments
    ADD CONSTRAINT supplier_payments_pkey PRIMARY KEY (id);


--
-- Name: supplier_price_history supplier_price_history_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.supplier_price_history
    ADD CONSTRAINT supplier_price_history_pkey PRIMARY KEY (id);


--
-- Name: supplier_prices supplier_prices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.supplier_prices
    ADD CONSTRAINT supplier_prices_pkey PRIMARY KEY (id);


--
-- Name: suppliers suppliers_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.suppliers
    ADD CONSTRAINT suppliers_pkey PRIMARY KEY (supplier_id);


--
-- Name: system_settings system_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.system_settings
    ADD CONSTRAINT system_settings_pkey PRIMARY KEY (id);


--
-- Name: therapeutic_bom_exports therapeutic_bom_exports_export_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_bom_exports
    ADD CONSTRAINT therapeutic_bom_exports_export_id_key UNIQUE (export_id);


--
-- Name: therapeutic_bom_exports therapeutic_bom_exports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_bom_exports
    ADD CONSTRAINT therapeutic_bom_exports_pkey PRIMARY KEY (status_request_key);


--
-- Name: therapeutic_delivery_requests therapeutic_delivery_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_delivery_requests
    ADD CONSTRAINT therapeutic_delivery_requests_pkey PRIMARY KEY (idempotency_key);


--
-- Name: therapeutic_status_requests therapeutic_status_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_status_requests
    ADD CONSTRAINT therapeutic_status_requests_pkey PRIMARY KEY (idempotency_key);


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);


--
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- Name: warehouse_catalog warehouse_catalog_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.warehouse_catalog
    ADD CONSTRAINT warehouse_catalog_pkey PRIMARY KEY (code);


--
-- Name: warehouse_catalog warehouse_catalog_warehouse_name_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.warehouse_catalog
    ADD CONSTRAINT warehouse_catalog_warehouse_name_key UNIQUE (warehouse_name);


--
-- Name: waste_records waste_records_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.waste_records
    ADD CONSTRAINT waste_records_pkey PRIMARY KEY (id);


--
-- Name: messages messages_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages
    ADD CONSTRAINT messages_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: messages_2026_11_07 messages_2026_11_07_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages_2026_11_07
    ADD CONSTRAINT messages_2026_11_07_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: messages_2026_11_08 messages_2026_11_08_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages_2026_11_08
    ADD CONSTRAINT messages_2026_11_08_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: messages_2026_11_09 messages_2026_11_09_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages_2026_11_09
    ADD CONSTRAINT messages_2026_11_09_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: messages_2026_11_10 messages_2026_11_10_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages_2026_11_10
    ADD CONSTRAINT messages_2026_11_10_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: messages_2026_11_11 messages_2026_11_11_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages_2026_11_11
    ADD CONSTRAINT messages_2026_11_11_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: messages_2026_11_12 messages_2026_11_12_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages_2026_11_12
    ADD CONSTRAINT messages_2026_11_12_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: messages_2026_11_13 messages_2026_11_13_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.messages_2026_11_13
    ADD CONSTRAINT messages_2026_11_13_pkey PRIMARY KEY (id, inserted_at);


--
-- Name: messages messages_payload_exclusive; Type: CHECK CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE realtime.messages
    ADD CONSTRAINT messages_payload_exclusive CHECK (((payload IS NULL) OR (binary_payload IS NULL))) NOT VALID;


--
-- Name: subscription pk_subscription; Type: CONSTRAINT; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE ONLY realtime.subscription
    ADD CONSTRAINT pk_subscription PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: realtime; Owner: supabase_admin
--

ALTER TABLE ONLY realtime.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: bucket_lifecycle_states bucket_lifecycle_states_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.bucket_lifecycle_states
    ADD CONSTRAINT bucket_lifecycle_states_pkey PRIMARY KEY (bucket_id);


--
-- Name: buckets_analytics buckets_analytics_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.buckets_analytics
    ADD CONSTRAINT buckets_analytics_pkey PRIMARY KEY (id);


--
-- Name: buckets buckets_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.buckets
    ADD CONSTRAINT buckets_pkey PRIMARY KEY (id);


--
-- Name: buckets_vectors buckets_vectors_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.buckets_vectors
    ADD CONSTRAINT buckets_vectors_pkey PRIMARY KEY (id);


--
-- Name: lifecycle_abandoned_artifacts lifecycle_abandoned_artifacts_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.lifecycle_abandoned_artifacts
    ADD CONSTRAINT lifecycle_abandoned_artifacts_pkey PRIMARY KEY (bucket_id, key);


--
-- Name: migrations migrations_name_key; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.migrations
    ADD CONSTRAINT migrations_name_key UNIQUE (name);


--
-- Name: migrations migrations_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.migrations
    ADD CONSTRAINT migrations_pkey PRIMARY KEY (id);


--
-- Name: objects objects_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.objects
    ADD CONSTRAINT objects_pkey PRIMARY KEY (id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_pkey PRIMARY KEY (id);


--
-- Name: s3_multipart_uploads s3_multipart_uploads_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.s3_multipart_uploads
    ADD CONSTRAINT s3_multipart_uploads_pkey PRIMARY KEY (id);


--
-- Name: vector_indexes vector_indexes_pkey; Type: CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.vector_indexes
    ADD CONSTRAINT vector_indexes_pkey PRIMARY KEY (id);


--
-- Name: schema_migrations schema_migrations_pkey; Type: CONSTRAINT; Schema: supabase_migrations; Owner: postgres
--

ALTER TABLE ONLY supabase_migrations.schema_migrations
    ADD CONSTRAINT schema_migrations_pkey PRIMARY KEY (version);


--
-- Name: audit_logs_instance_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX audit_logs_instance_id_idx ON auth.audit_log_entries USING btree (instance_id);


--
-- Name: confirmation_token_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX confirmation_token_idx ON auth.users USING btree (confirmation_token) WHERE ((confirmation_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: custom_oauth_providers_created_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX custom_oauth_providers_created_at_idx ON auth.custom_oauth_providers USING btree (created_at);


--
-- Name: custom_oauth_providers_enabled_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX custom_oauth_providers_enabled_idx ON auth.custom_oauth_providers USING btree (enabled);


--
-- Name: custom_oauth_providers_identifier_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX custom_oauth_providers_identifier_idx ON auth.custom_oauth_providers USING btree (identifier);


--
-- Name: custom_oauth_providers_provider_type_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX custom_oauth_providers_provider_type_idx ON auth.custom_oauth_providers USING btree (provider_type);


--
-- Name: email_change_token_current_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX email_change_token_current_idx ON auth.users USING btree (email_change_token_current) WHERE ((email_change_token_current)::text !~ '^[0-9 ]*$'::text);


--
-- Name: email_change_token_new_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX email_change_token_new_idx ON auth.users USING btree (email_change_token_new) WHERE ((email_change_token_new)::text !~ '^[0-9 ]*$'::text);


--
-- Name: factor_id_created_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX factor_id_created_at_idx ON auth.mfa_factors USING btree (user_id, created_at);


--
-- Name: flow_state_created_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX flow_state_created_at_idx ON auth.flow_state USING btree (created_at DESC);


--
-- Name: identities_email_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX identities_email_idx ON auth.identities USING btree (email text_pattern_ops);


--
-- Name: INDEX identities_email_idx; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON INDEX auth.identities_email_idx IS 'Auth: Ensures indexed queries on the email column';


--
-- Name: identities_user_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX identities_user_id_idx ON auth.identities USING btree (user_id);


--
-- Name: idx_auth_code; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX idx_auth_code ON auth.flow_state USING btree (auth_code);


--
-- Name: idx_oauth_client_states_created_at; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX idx_oauth_client_states_created_at ON auth.oauth_client_states USING btree (created_at);


--
-- Name: idx_user_id_auth_method; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX idx_user_id_auth_method ON auth.flow_state USING btree (user_id, authentication_method);


--
-- Name: idx_users_created_at_desc; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX idx_users_created_at_desc ON auth.users USING btree (created_at DESC);


--
-- Name: idx_users_email; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX idx_users_email ON auth.users USING btree (email);


--
-- Name: idx_users_last_sign_in_at_desc; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX idx_users_last_sign_in_at_desc ON auth.users USING btree (last_sign_in_at DESC);


--
-- Name: idx_users_name; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX idx_users_name ON auth.users USING btree (((raw_user_meta_data ->> 'name'::text))) WHERE ((raw_user_meta_data ->> 'name'::text) IS NOT NULL);


--
-- Name: mfa_challenge_created_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX mfa_challenge_created_at_idx ON auth.mfa_challenges USING btree (created_at DESC);


--
-- Name: mfa_factors_user_friendly_name_unique; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX mfa_factors_user_friendly_name_unique ON auth.mfa_factors USING btree (friendly_name, user_id) WHERE (TRIM(BOTH FROM friendly_name) <> ''::text);


--
-- Name: mfa_factors_user_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX mfa_factors_user_id_idx ON auth.mfa_factors USING btree (user_id);


--
-- Name: mfa_recovery_codes_set_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX mfa_recovery_codes_set_id_idx ON auth.mfa_recovery_codes USING btree (mfa_recovery_code_set_id);


--
-- Name: oauth_auth_pending_exp_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX oauth_auth_pending_exp_idx ON auth.oauth_authorizations USING btree (expires_at) WHERE (status = 'pending'::auth.oauth_authorization_status);


--
-- Name: oauth_clients_deleted_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX oauth_clients_deleted_at_idx ON auth.oauth_clients USING btree (deleted_at);


--
-- Name: oauth_consents_active_client_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX oauth_consents_active_client_idx ON auth.oauth_consents USING btree (client_id) WHERE (revoked_at IS NULL);


--
-- Name: oauth_consents_active_user_client_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX oauth_consents_active_user_client_idx ON auth.oauth_consents USING btree (user_id, client_id) WHERE (revoked_at IS NULL);


--
-- Name: oauth_consents_user_order_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX oauth_consents_user_order_idx ON auth.oauth_consents USING btree (user_id, granted_at DESC);


--
-- Name: one_time_tokens_relates_to_hash_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX one_time_tokens_relates_to_hash_idx ON auth.one_time_tokens USING hash (relates_to);


--
-- Name: one_time_tokens_token_hash_hash_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX one_time_tokens_token_hash_hash_idx ON auth.one_time_tokens USING hash (token_hash);


--
-- Name: one_time_tokens_user_id_token_type_key; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX one_time_tokens_user_id_token_type_key ON auth.one_time_tokens USING btree (user_id, token_type);


--
-- Name: reauthentication_token_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX reauthentication_token_idx ON auth.users USING btree (reauthentication_token) WHERE ((reauthentication_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: recovery_token_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX recovery_token_idx ON auth.users USING btree (recovery_token) WHERE ((recovery_token)::text !~ '^[0-9 ]*$'::text);


--
-- Name: refresh_tokens_instance_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX refresh_tokens_instance_id_idx ON auth.refresh_tokens USING btree (instance_id);


--
-- Name: refresh_tokens_instance_id_user_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX refresh_tokens_instance_id_user_id_idx ON auth.refresh_tokens USING btree (instance_id, user_id);


--
-- Name: refresh_tokens_parent_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX refresh_tokens_parent_idx ON auth.refresh_tokens USING btree (parent);


--
-- Name: refresh_tokens_session_id_revoked_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX refresh_tokens_session_id_revoked_idx ON auth.refresh_tokens USING btree (session_id, revoked);


--
-- Name: refresh_tokens_updated_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX refresh_tokens_updated_at_idx ON auth.refresh_tokens USING btree (updated_at DESC);


--
-- Name: saml_providers_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX saml_providers_sso_provider_id_idx ON auth.saml_providers USING btree (sso_provider_id);


--
-- Name: saml_relay_states_created_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX saml_relay_states_created_at_idx ON auth.saml_relay_states USING btree (created_at DESC);


--
-- Name: saml_relay_states_for_email_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX saml_relay_states_for_email_idx ON auth.saml_relay_states USING btree (for_email);


--
-- Name: saml_relay_states_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX saml_relay_states_sso_provider_id_idx ON auth.saml_relay_states USING btree (sso_provider_id);


--
-- Name: scim_tokens_expires_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_tokens_expires_at_idx ON auth.scim_tokens USING btree (expires_at);


--
-- Name: scim_tokens_revoked_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_tokens_revoked_at_idx ON auth.scim_tokens USING btree (revoked_at);


--
-- Name: scim_tokens_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_tokens_sso_provider_id_idx ON auth.scim_tokens USING btree (sso_provider_id);


--
-- Name: scim_tokens_token_hash_key; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX scim_tokens_token_hash_key ON auth.scim_tokens USING btree (token_hash);


--
-- Name: scim_users_created_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_users_created_at_idx ON auth.scim_users USING btree (sso_provider_id, created_at, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_deleted_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_users_deleted_at_idx ON auth.scim_users USING btree (deleted_at);


--
-- Name: scim_users_external_id_key; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX scim_users_external_id_key ON auth.scim_users USING btree (sso_provider_id, external_id) WHERE ((external_id IS NOT NULL) AND (deleted_at IS NULL));


--
-- Name: scim_users_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_users_id_idx ON auth.scim_users USING btree (sso_provider_id, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_users_sso_provider_id_idx ON auth.scim_users USING btree (sso_provider_id);


--
-- Name: scim_users_updated_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_users_updated_at_idx ON auth.scim_users USING btree (sso_provider_id, updated_at, id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_user_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_users_user_id_idx ON auth.scim_users USING btree (user_id);


--
-- Name: scim_users_user_name_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX scim_users_user_name_idx ON auth.scim_users USING btree (sso_provider_id, user_name COLLATE "C", id) WHERE (deleted_at IS NULL);


--
-- Name: scim_users_user_name_key; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX scim_users_user_name_key ON auth.scim_users USING btree (sso_provider_id, user_name) WHERE (deleted_at IS NULL);


--
-- Name: sessions_not_after_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX sessions_not_after_idx ON auth.sessions USING btree (not_after DESC);


--
-- Name: sessions_oauth_client_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX sessions_oauth_client_id_idx ON auth.sessions USING btree (oauth_client_id);


--
-- Name: sessions_user_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX sessions_user_id_idx ON auth.sessions USING btree (user_id);


--
-- Name: sso_domains_domain_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX sso_domains_domain_idx ON auth.sso_domains USING btree (lower(domain));


--
-- Name: sso_domains_sso_provider_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX sso_domains_sso_provider_id_idx ON auth.sso_domains USING btree (sso_provider_id);


--
-- Name: sso_providers_resource_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX sso_providers_resource_id_idx ON auth.sso_providers USING btree (lower(resource_id));


--
-- Name: sso_providers_resource_id_pattern_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX sso_providers_resource_id_pattern_idx ON auth.sso_providers USING btree (resource_id text_pattern_ops);


--
-- Name: unique_phone_factor_per_user; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX unique_phone_factor_per_user ON auth.mfa_factors USING btree (user_id, phone);


--
-- Name: user_id_created_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX user_id_created_at_idx ON auth.sessions USING btree (user_id, created_at);


--
-- Name: users_email_partial_key; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX users_email_partial_key ON auth.users USING btree (email) WHERE (is_sso_user = false);


--
-- Name: INDEX users_email_partial_key; Type: COMMENT; Schema: auth; Owner: supabase_auth_admin
--

COMMENT ON INDEX auth.users_email_partial_key IS 'Auth: A partial unique index that applies only when is_sso_user is false';


--
-- Name: users_instance_id_email_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX users_instance_id_email_idx ON auth.users USING btree (instance_id, lower((email)::text));


--
-- Name: users_instance_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX users_instance_id_idx ON auth.users USING btree (instance_id);


--
-- Name: users_is_anonymous_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX users_is_anonymous_idx ON auth.users USING btree (is_anonymous);


--
-- Name: webauthn_challenges_expires_at_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX webauthn_challenges_expires_at_idx ON auth.webauthn_challenges USING btree (expires_at);


--
-- Name: webauthn_challenges_user_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX webauthn_challenges_user_id_idx ON auth.webauthn_challenges USING btree (user_id);


--
-- Name: webauthn_credentials_credential_id_key; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE UNIQUE INDEX webauthn_credentials_credential_id_key ON auth.webauthn_credentials USING btree (credential_id);


--
-- Name: webauthn_credentials_user_id_idx; Type: INDEX; Schema: auth; Owner: supabase_auth_admin
--

CREATE INDEX webauthn_credentials_user_id_idx ON auth.webauthn_credentials USING btree (user_id);


--
-- Name: ccp_soft_gate_overrides_batch_expiry_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX ccp_soft_gate_overrides_batch_expiry_idx ON public.ccp_soft_gate_overrides USING btree (batch_id, gate_type, expires_at DESC) WHERE (consumed_at IS NULL);


--
-- Name: ccp_soft_gate_overrides_idempotency_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX ccp_soft_gate_overrides_idempotency_key_idx ON public.ccp_soft_gate_overrides USING btree (idempotency_key) WHERE (idempotency_key IS NOT NULL);


--
-- Name: confidential_supplier_contracts_idempotency_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX confidential_supplier_contracts_idempotency_key_idx ON public.confidential_supplier_contracts USING btree (idempotency_key) WHERE (idempotency_key IS NOT NULL);


--
-- Name: confidential_supplier_contracts_lookup_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX confidential_supplier_contracts_lookup_idx ON public.confidential_supplier_contracts USING btree (supplier_id, ingredient_id, effective_from DESC) WHERE is_active;


--
-- Name: dish_bom_one_approved_per_dish; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX dish_bom_one_approved_per_dish ON public.dish_bom_versions USING btree (dish_id) WHERE (status = 'APPROVED'::text);


--
-- Name: hnm_attendance_staff_date_shift_unique; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX hnm_attendance_staff_date_shift_unique ON public.hnm_attendance USING btree (staff_id, work_date, shift_id) WHERE (shift_id IS NOT NULL);


--
-- Name: hnm_ccp_logs_idempotency_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX hnm_ccp_logs_idempotency_key_idx ON public.hnm_ccp_logs USING btree (idempotency_key) WHERE (idempotency_key IS NOT NULL);


--
-- Name: hnm_ccp_logs_production_batch_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX hnm_ccp_logs_production_batch_id_idx ON public.hnm_ccp_logs USING btree (production_batch_id, created_at DESC);


--
-- Name: hnm_contract_addenda_contract_date_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX hnm_contract_addenda_contract_date_idx ON public.hnm_contract_addenda USING btree (contract_id, effective_from DESC, created_at DESC);


--
-- Name: hnm_payrolls_staff_month_unique; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX hnm_payrolls_staff_month_unique ON public.hnm_payrolls USING btree (staff_id, month_year);


--
-- Name: hnm_pos_devices_name_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX hnm_pos_devices_name_idx ON public.hnm_pos_devices USING btree (lower(btrim(device_name)));


--
-- Name: hnm_stocktake_lines_session_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX hnm_stocktake_lines_session_idx ON public.hnm_stocktake_lines USING btree (session_id, batch_code, batch_id);


--
-- Name: hnm_stocktake_sessions_date_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX hnm_stocktake_sessions_date_idx ON public.hnm_stocktake_sessions USING btree (stocktake_date DESC, created_at DESC);


--
-- Name: hnm_therapeutic_orders_production_batch_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX hnm_therapeutic_orders_production_batch_idx ON public.hnm_therapeutic_orders USING btree (production_batch_id, status);


--
-- Name: hnm_three_step_inspections_disposal_idempotency_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX hnm_three_step_inspections_disposal_idempotency_key_idx ON public.hnm_three_step_inspections USING btree (disposal_idempotency_key) WHERE (disposal_idempotency_key IS NOT NULL);


--
-- Name: hnm_three_step_inspections_idempotency_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX hnm_three_step_inspections_idempotency_key_idx ON public.hnm_three_step_inspections USING btree (idempotency_key) WHERE (idempotency_key IS NOT NULL);


--
-- Name: hnm_three_step_inspections_production_batch_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX hnm_three_step_inspections_production_batch_id_idx ON public.hnm_three_step_inspections USING btree (production_batch_id, step_type);


--
-- Name: inventory_batches_source_po_id_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX inventory_batches_source_po_id_idx ON public.inventory_batches USING btree (source_po_id) WHERE (source_po_id IS NOT NULL);


--
-- Name: production_batches_delivery_idempotency_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX production_batches_delivery_idempotency_key_idx ON public.production_batches USING btree (delivery_idempotency_key) WHERE (delivery_idempotency_key IS NOT NULL);


--
-- Name: production_batches_therapeutic_group_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX production_batches_therapeutic_group_idx ON public.production_batches USING btree (batch_date, therapeutic_meal_session, therapeutic_diet_code, therapeutic_group_revision) WHERE (therapeutic_recipe_id IS NOT NULL);


--
-- Name: products_name_unique; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX products_name_unique ON public.products USING btree (lower(btrim(COALESCE(name, product_name))));


--
-- Name: products_product_id_unique; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX products_product_id_unique ON public.products USING btree (product_id);


--
-- Name: purchase_orders_master02_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX purchase_orders_master02_key_idx ON public.purchase_orders USING btree (master02_key) WHERE (master02_key IS NOT NULL);


--
-- Name: purchase_orders_receipt_idempotency_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX purchase_orders_receipt_idempotency_key_idx ON public.purchase_orders USING btree (receipt_idempotency_key) WHERE (receipt_idempotency_key IS NOT NULL);


--
-- Name: sabl_delivery_batch_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX sabl_delivery_batch_status_idx ON public.sabl_delivery_records USING btree (batch_id, status);


--
-- Name: sales_transactions_idempotency_key_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX sales_transactions_idempotency_key_idx ON public.sales_transactions USING btree (idempotency_key) WHERE (idempotency_key IS NOT NULL);


--
-- Name: shifts_staff_date_type_unique; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX shifts_staff_date_type_unique ON public.shifts USING btree (staff_id, shift_date, shift_type) WHERE (staff_id IS NOT NULL);


--
-- Name: supplier_payables_supplier_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX supplier_payables_supplier_status_idx ON public.supplier_payables USING btree (supplier_id, status, created_at DESC);


--
-- Name: ix_realtime_subscription_entity; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX ix_realtime_subscription_entity ON realtime.subscription USING btree (entity);


--
-- Name: messages_replay_index; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX messages_replay_index ON ONLY realtime.messages USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: messages_2026_11_07_topic_inserted_at_coalesce_idx; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX messages_2026_11_07_topic_inserted_at_coalesce_idx ON realtime.messages_2026_11_07 USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: messages_2026_11_08_topic_inserted_at_coalesce_idx; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX messages_2026_11_08_topic_inserted_at_coalesce_idx ON realtime.messages_2026_11_08 USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: messages_2026_11_09_topic_inserted_at_coalesce_idx; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX messages_2026_11_09_topic_inserted_at_coalesce_idx ON realtime.messages_2026_11_09 USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: messages_2026_11_10_topic_inserted_at_coalesce_idx; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX messages_2026_11_10_topic_inserted_at_coalesce_idx ON realtime.messages_2026_11_10 USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: messages_2026_11_11_topic_inserted_at_coalesce_idx; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX messages_2026_11_11_topic_inserted_at_coalesce_idx ON realtime.messages_2026_11_11 USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: messages_2026_11_12_topic_inserted_at_coalesce_idx; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX messages_2026_11_12_topic_inserted_at_coalesce_idx ON realtime.messages_2026_11_12 USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: messages_2026_11_13_topic_inserted_at_coalesce_idx; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE INDEX messages_2026_11_13_topic_inserted_at_coalesce_idx ON realtime.messages_2026_11_13 USING btree (topic, inserted_at DESC, COALESCE(expires_at, 'infinity'::timestamp without time zone)) WHERE ((extension = 'broadcast'::text) AND (private = true));


--
-- Name: subscription_subscription_id_entity_filters_hash_key; Type: INDEX; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE UNIQUE INDEX subscription_subscription_id_entity_filters_hash_key ON realtime.subscription USING btree (subscription_id, entity, realtime.filters_hash(filters), action_filter, COALESCE(selected_columns, '{}'::text[]));


--
-- Name: bname; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE UNIQUE INDEX bname ON storage.buckets USING btree (name);


--
-- Name: bucket_lifecycle_states_due_idx; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE INDEX bucket_lifecycle_states_due_idx ON storage.bucket_lifecycle_states USING btree (next_run_at, bucket_id) WHERE (next_run_at IS NOT NULL);


--
-- Name: buckets_analytics_unique_name_idx; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE UNIQUE INDEX buckets_analytics_unique_name_idx ON storage.buckets_analytics USING btree (name) WHERE (deleted_at IS NULL);


--
-- Name: idx_multipart_uploads_list; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE INDEX idx_multipart_uploads_list ON storage.s3_multipart_uploads USING btree (bucket_id, key, created_at);


--
-- Name: idx_objects_bucket_id_name; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE INDEX idx_objects_bucket_id_name ON storage.objects USING btree (bucket_id, name COLLATE "C");


--
-- Name: idx_objects_bucket_id_name_lower; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE INDEX idx_objects_bucket_id_name_lower ON storage.objects USING btree (bucket_id, lower(name) COLLATE "C");


--
-- Name: idx_objects_current_version; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE UNIQUE INDEX idx_objects_current_version ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE (archived_at IS NULL);


--
-- Name: idx_objects_delete_markers; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE INDEX idx_objects_delete_markers ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE is_delete_marker;


--
-- Name: idx_objects_null_version; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE UNIQUE INDEX idx_objects_null_version ON storage.objects USING btree (bucket_id, name COLLATE "C") WHERE (NOT is_versioned);


--
-- Name: lifecycle_abandoned_artifacts_attempted_at_idx; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE INDEX lifecycle_abandoned_artifacts_attempted_at_idx ON storage.lifecycle_abandoned_artifacts USING btree (attempted_at);


--
-- Name: name_prefix_search; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE INDEX name_prefix_search ON storage.objects USING btree (name text_pattern_ops);


--
-- Name: objects_archived_due_idx; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE INDEX objects_archived_due_idx ON storage.objects USING btree (bucket_id, archived_at, name COLLATE "C") INCLUDE (id, version, is_delete_marker) WHERE (archived_at IS NOT NULL);


--
-- Name: objects_archived_order_uq; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE UNIQUE INDEX objects_archived_order_uq ON storage.objects USING btree (bucket_id, name COLLATE "C", archived_at) WHERE (archived_at IS NOT NULL);


--
-- Name: objects_bucket_id_name_version_key; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE UNIQUE INDEX objects_bucket_id_name_version_key ON storage.objects USING btree (bucket_id, name COLLATE "C", version) NULLS NOT DISTINCT;


--
-- Name: vector_indexes_name_bucket_id_idx; Type: INDEX; Schema: storage; Owner: supabase_storage_admin
--

CREATE UNIQUE INDEX vector_indexes_name_bucket_id_idx ON storage.vector_indexes USING btree (name, bucket_id);


--
-- Name: messages_2026_11_07_pkey; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_pkey ATTACH PARTITION realtime.messages_2026_11_07_pkey;


--
-- Name: messages_2026_11_07_topic_inserted_at_coalesce_idx; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_replay_index ATTACH PARTITION realtime.messages_2026_11_07_topic_inserted_at_coalesce_idx;


--
-- Name: messages_2026_11_08_pkey; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_pkey ATTACH PARTITION realtime.messages_2026_11_08_pkey;


--
-- Name: messages_2026_11_08_topic_inserted_at_coalesce_idx; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_replay_index ATTACH PARTITION realtime.messages_2026_11_08_topic_inserted_at_coalesce_idx;


--
-- Name: messages_2026_11_09_pkey; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_pkey ATTACH PARTITION realtime.messages_2026_11_09_pkey;


--
-- Name: messages_2026_11_09_topic_inserted_at_coalesce_idx; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_replay_index ATTACH PARTITION realtime.messages_2026_11_09_topic_inserted_at_coalesce_idx;


--
-- Name: messages_2026_11_10_pkey; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_pkey ATTACH PARTITION realtime.messages_2026_11_10_pkey;


--
-- Name: messages_2026_11_10_topic_inserted_at_coalesce_idx; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_replay_index ATTACH PARTITION realtime.messages_2026_11_10_topic_inserted_at_coalesce_idx;


--
-- Name: messages_2026_11_11_pkey; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_pkey ATTACH PARTITION realtime.messages_2026_11_11_pkey;


--
-- Name: messages_2026_11_11_topic_inserted_at_coalesce_idx; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_replay_index ATTACH PARTITION realtime.messages_2026_11_11_topic_inserted_at_coalesce_idx;


--
-- Name: messages_2026_11_12_pkey; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_pkey ATTACH PARTITION realtime.messages_2026_11_12_pkey;


--
-- Name: messages_2026_11_12_topic_inserted_at_coalesce_idx; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_replay_index ATTACH PARTITION realtime.messages_2026_11_12_topic_inserted_at_coalesce_idx;


--
-- Name: messages_2026_11_13_pkey; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_pkey ATTACH PARTITION realtime.messages_2026_11_13_pkey;


--
-- Name: messages_2026_11_13_topic_inserted_at_coalesce_idx; Type: INDEX ATTACH; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER INDEX realtime.messages_replay_index ATTACH PARTITION realtime.messages_2026_11_13_topic_inserted_at_coalesce_idx;


--
-- Name: hnm_therapeutic_orders assign_therapeutic_order_batch; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER assign_therapeutic_order_batch BEFORE INSERT OR UPDATE ON public.hnm_therapeutic_orders FOR EACH ROW EXECUTE FUNCTION public.assign_therapeutic_order_batch();


--
-- Name: accounting_locks audit_accounting_locks_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_accounting_locks_trigger AFTER INSERT OR DELETE OR UPDATE ON public.accounting_locks FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: accounting_periods audit_accounting_periods_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_accounting_periods_trigger AFTER INSERT OR DELETE OR UPDATE ON public.accounting_periods FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: audit_logs_default audit_audit_logs_default_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_audit_logs_default_trigger AFTER INSERT OR DELETE OR UPDATE ON public.audit_logs_default FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: branches audit_branches_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_branches_trigger AFTER INSERT OR DELETE OR UPDATE ON public.branches FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: ccp_soft_gate_overrides audit_ccp_soft_gate_overrides_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_ccp_soft_gate_overrides_trigger AFTER INSERT OR DELETE OR UPDATE ON public.ccp_soft_gate_overrides FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: confidential_supplier_contracts audit_confidential_supplier_contracts_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_confidential_supplier_contracts_trigger AFTER INSERT OR DELETE OR UPDATE ON public.confidential_supplier_contracts FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: daily_operating_costs audit_daily_operating_costs_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_daily_operating_costs_trigger AFTER INSERT OR DELETE OR UPDATE ON public.daily_operating_costs FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: dish_bom_items audit_dish_bom_items_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_dish_bom_items_trigger AFTER INSERT OR DELETE OR UPDATE ON public.dish_bom_items FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: dish_bom_versions audit_dish_bom_versions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_dish_bom_versions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.dish_bom_versions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: dishes audit_dishes_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_dishes_trigger AFTER INSERT OR DELETE OR UPDATE ON public.dishes FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: document_folders audit_document_folders_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_document_folders_trigger AFTER INSERT OR DELETE OR UPDATE ON public.document_folders FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: document_lines audit_document_lines_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_document_lines_trigger AFTER INSERT OR DELETE OR UPDATE ON public.document_lines FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: document_metadata audit_document_metadata_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_document_metadata_trigger AFTER INSERT OR DELETE OR UPDATE ON public.document_metadata FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: document_sequences audit_document_sequences_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_document_sequences_trigger AFTER INSERT OR DELETE OR UPDATE ON public.document_sequences FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: documents audit_documents_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_documents_trigger AFTER INSERT OR DELETE OR UPDATE ON public.documents FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: fefo_export_allocations audit_fefo_export_allocations_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_fefo_export_allocations_trigger AFTER INSERT OR DELETE OR UPDATE ON public.fefo_export_allocations FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: fefo_export_requests audit_fefo_export_requests_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_fefo_export_requests_trigger AFTER INSERT OR DELETE OR UPDATE ON public.fefo_export_requests FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_aidet_evaluations audit_hnm_aidet_evaluations_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_aidet_evaluations_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_aidet_evaluations FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_approval_requests audit_hnm_approval_requests_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_approval_requests_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_approval_requests FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_attendance audit_hnm_attendance_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_attendance_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_attendance FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_audit_logs audit_hnm_audit_logs_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_audit_logs_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_audit_logs FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_candidates audit_hnm_candidates_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_candidates_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_candidates FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_canteen_milestones audit_hnm_canteen_milestones_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_canteen_milestones_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_canteen_milestones FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_canteen_pos_reconciliations audit_hnm_canteen_pos_reconciliations_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_canteen_pos_reconciliations_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_canteen_pos_reconciliations FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_canteen_shifts audit_hnm_canteen_shifts_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_canteen_shifts_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_canteen_shifts FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_ccp_logs audit_hnm_ccp_logs_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_ccp_logs_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_ccp_logs FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_contract_addenda audit_hnm_contract_addenda_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_contract_addenda_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_contract_addenda FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_contracts audit_hnm_contracts_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_contracts_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_contracts FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_correspondences audit_hnm_correspondences_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_correspondences_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_correspondences FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_csat_actions audit_hnm_csat_actions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_csat_actions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_csat_actions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_csat_corrections audit_hnm_csat_corrections_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_csat_corrections_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_csat_corrections FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_csat_surveys audit_hnm_csat_surveys_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_csat_surveys_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_csat_surveys FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_daily_menus audit_hnm_daily_menus_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_daily_menus_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_daily_menus FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_departments audit_hnm_departments_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_departments_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_departments FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_diets audit_hnm_diets_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_diets_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_diets FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_dish_bom audit_hnm_dish_bom_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_dish_bom_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_dish_bom FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_dish_boms audit_hnm_dish_boms_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_dish_boms_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_dish_boms FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_dishes audit_hnm_dishes_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_dishes_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_dishes FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_distribution_history audit_hnm_distribution_history_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_distribution_history_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_distribution_history FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_distribution_logs audit_hnm_distribution_logs_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_distribution_logs_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_distribution_logs FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_documents_repository audit_hnm_documents_repository_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_documents_repository_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_documents_repository FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_food_cost_actions audit_hnm_food_cost_actions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_food_cost_actions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_food_cost_actions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_food_cost_rca_submissions audit_hnm_food_cost_rca_submissions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_food_cost_rca_submissions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_food_cost_rca_submissions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_food_cost_reports audit_hnm_food_cost_reports_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_food_cost_reports_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_food_cost_reports FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_food_safety_alerts audit_hnm_food_safety_alerts_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_food_safety_alerts_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_food_safety_alerts FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_food_safety_incident_updates audit_hnm_food_safety_incident_updates_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_food_safety_incident_updates_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_food_safety_incident_updates FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_food_safety_incidents audit_hnm_food_safety_incidents_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_food_safety_incidents_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_food_safety_incidents FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_food_safety_logs audit_hnm_food_safety_logs_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_food_safety_logs_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_food_safety_logs FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_incidents audit_hnm_incidents_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_incidents_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_incidents FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_inventory_transactions audit_hnm_inventory_transactions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_inventory_transactions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_inventory_transactions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_management_report_changes audit_hnm_management_report_changes_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_management_report_changes_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_management_report_changes FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_management_reports audit_hnm_management_reports_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_management_reports_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_management_reports FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_meal_distributions audit_hnm_meal_distributions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_meal_distributions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_meal_distributions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_menu_items audit_hnm_menu_items_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_menu_items_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_menu_items FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_menus audit_hnm_menus_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_menus_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_menus FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_payroll audit_hnm_payroll_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_payroll_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_payroll FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_payrolls audit_hnm_payrolls_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_payrolls_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_payrolls FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_pos_device_credentials audit_hnm_pos_device_credentials_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_pos_device_credentials_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_pos_device_credentials FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_pos_device_sync_status audit_hnm_pos_device_sync_status_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_pos_device_sync_status_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_pos_device_sync_status FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_pos_devices audit_hnm_pos_devices_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_pos_devices_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_pos_devices FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_pos_orders audit_hnm_pos_orders_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_pos_orders_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_pos_orders FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_products audit_hnm_products_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_products_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_products FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_recruitment_campaigns audit_hnm_recruitment_campaigns_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_recruitment_campaigns_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_recruitment_campaigns FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_salary_scales audit_hnm_salary_scales_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_salary_scales_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_salary_scales FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_sop_assessments audit_hnm_sop_assessments_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_sop_assessments_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_sop_assessments FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_sop_provisional_approvals audit_hnm_sop_provisional_approvals_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_sop_provisional_approvals_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_sop_provisional_approvals FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_staff_profiles audit_hnm_staff_profiles_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_staff_profiles_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_staff_profiles FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_staffs audit_hnm_staffs_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_staffs_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_staffs FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_stocktake_audit_logs audit_hnm_stocktake_audit_logs_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_stocktake_audit_logs_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_stocktake_audit_logs FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_stocktake_lines audit_hnm_stocktake_lines_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_stocktake_lines_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_stocktake_lines FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_stocktake_sessions audit_hnm_stocktake_sessions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_stocktake_sessions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_stocktake_sessions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_storage_checks audit_hnm_storage_checks_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_storage_checks_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_storage_checks FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_storage_incident_assignments audit_hnm_storage_incident_assignments_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_storage_incident_assignments_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_storage_incident_assignments FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_storage_incidents audit_hnm_storage_incidents_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_storage_incidents_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_storage_incidents FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_supplier_assessments audit_hnm_supplier_assessments_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_supplier_assessments_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_supplier_assessments FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_supplier_ncr audit_hnm_supplier_ncr_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_supplier_ncr_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_supplier_ncr FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_supplier_price_positions audit_hnm_supplier_price_positions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_supplier_price_positions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_supplier_price_positions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_surveys audit_hnm_surveys_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_surveys_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_surveys FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_therapeutic_orders audit_hnm_therapeutic_orders_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_therapeutic_orders_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_therapeutic_orders FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_three_step_inspections audit_hnm_three_step_inspections_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_three_step_inspections_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_three_step_inspections FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_training_catalog_changes audit_hnm_training_catalog_changes_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_training_catalog_changes_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_training_catalog_changes FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_training_catalog audit_hnm_training_catalog_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_training_catalog_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_training_catalog FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_violations audit_hnm_violations_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_violations_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_violations FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_visual_a1_scores audit_hnm_visual_a1_scores_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_visual_a1_scores_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_visual_a1_scores FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_visual_quiz_attempts audit_hnm_visual_quiz_attempts_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_visual_quiz_attempts_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_visual_quiz_attempts FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_visual_quiz_changes audit_hnm_visual_quiz_changes_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_visual_quiz_changes_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_visual_quiz_changes FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_visual_quiz_questions audit_hnm_visual_quiz_questions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_visual_quiz_questions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_visual_quiz_questions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_waste_archive_log audit_hnm_waste_archive_log_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_waste_archive_log_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_waste_archive_log FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: hnm_waste_revisions audit_hnm_waste_revisions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_hnm_waste_revisions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.hnm_waste_revisions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: ingredient_receipt_requests audit_ingredient_receipt_requests_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_ingredient_receipt_requests_trigger AFTER INSERT OR DELETE OR UPDATE ON public.ingredient_receipt_requests FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: ingredients audit_ingredients_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_ingredients_trigger AFTER INSERT OR DELETE OR UPDATE ON public.ingredients FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: inventory_batches audit_inventory_batches_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_inventory_batches_trigger AFTER INSERT OR DELETE OR UPDATE ON public.inventory_batches FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: outbox_events audit_outbox_events_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_outbox_events_trigger AFTER INSERT OR DELETE OR UPDATE ON public.outbox_events FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: production_batches audit_production_batches_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_production_batches_trigger AFTER INSERT OR DELETE OR UPDATE ON public.production_batches FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: products audit_products_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_products_trigger AFTER INSERT OR DELETE OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: purchase_order_details audit_purchase_order_details_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_purchase_order_details_trigger AFTER INSERT OR DELETE OR UPDATE ON public.purchase_order_details FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: purchase_orders audit_purchase_orders_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_purchase_orders_trigger AFTER INSERT OR DELETE OR UPDATE ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: role_permissions audit_role_permissions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_role_permissions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.role_permissions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: sabl_delivery_actions audit_sabl_delivery_actions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_sabl_delivery_actions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.sabl_delivery_actions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: sabl_delivery_incidents audit_sabl_delivery_incidents_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_sabl_delivery_incidents_trigger AFTER INSERT OR DELETE OR UPDATE ON public.sabl_delivery_incidents FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: sabl_delivery_records audit_sabl_delivery_records_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_sabl_delivery_records_trigger AFTER INSERT OR DELETE OR UPDATE ON public.sabl_delivery_records FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: sales_transactions audit_sales_transactions_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_sales_transactions_trigger AFTER INSERT OR DELETE OR UPDATE ON public.sales_transactions FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: settings audit_settings_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_settings_trigger AFTER INSERT OR DELETE OR UPDATE ON public.settings FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: shifts audit_shifts_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_shifts_trigger AFTER INSERT OR DELETE OR UPDATE ON public.shifts FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: staff audit_staff_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_staff_trigger AFTER INSERT OR DELETE OR UPDATE ON public.staff FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: stock_exports audit_stock_exports_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_stock_exports_trigger AFTER INSERT OR DELETE OR UPDATE ON public.stock_exports FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: supplier_payables audit_supplier_payables_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_supplier_payables_trigger AFTER INSERT OR DELETE OR UPDATE ON public.supplier_payables FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: supplier_payments audit_supplier_payments_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_supplier_payments_trigger AFTER INSERT OR DELETE OR UPDATE ON public.supplier_payments FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: supplier_price_history audit_supplier_price_history_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_supplier_price_history_trigger AFTER INSERT OR DELETE OR UPDATE ON public.supplier_price_history FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: supplier_prices audit_supplier_prices_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_supplier_prices_trigger AFTER INSERT OR DELETE OR UPDATE ON public.supplier_prices FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: suppliers audit_suppliers_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_suppliers_trigger AFTER INSERT OR DELETE OR UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: system_settings audit_system_settings_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_system_settings_trigger AFTER INSERT OR DELETE OR UPDATE ON public.system_settings FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: therapeutic_bom_exports audit_therapeutic_bom_exports_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_therapeutic_bom_exports_trigger AFTER INSERT OR DELETE OR UPDATE ON public.therapeutic_bom_exports FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: therapeutic_delivery_requests audit_therapeutic_delivery_requests_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_therapeutic_delivery_requests_trigger AFTER INSERT OR DELETE OR UPDATE ON public.therapeutic_delivery_requests FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: therapeutic_status_requests audit_therapeutic_status_requests_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_therapeutic_status_requests_trigger AFTER INSERT OR DELETE OR UPDATE ON public.therapeutic_status_requests FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: user_roles audit_user_roles_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_user_roles_trigger AFTER INSERT OR DELETE OR UPDATE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: users audit_users_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_users_trigger AFTER INSERT OR DELETE OR UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: warehouse_catalog audit_warehouse_catalog_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_warehouse_catalog_trigger AFTER INSERT OR DELETE OR UPDATE ON public.warehouse_catalog FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: waste_records audit_waste_records_trigger; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER audit_waste_records_trigger AFTER INSERT OR DELETE OR UPDATE ON public.waste_records FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();


--
-- Name: purchase_orders create_supplier_payable_for_received_po; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER create_supplier_payable_for_received_po AFTER UPDATE OF status ON public.purchase_orders FOR EACH ROW WHEN ((new.status = ANY (ARRAY['RECEIVED'::text, 'COMPLETED_IMPORT'::text, 'COMPLETED'::text]))) EXECUTE FUNCTION public.create_supplier_payable_for_received_po();

ALTER TABLE public.purchase_orders DISABLE TRIGGER create_supplier_payable_for_received_po;


--
-- Name: production_batches enforce_batch_delivery_qa; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER enforce_batch_delivery_qa BEFORE UPDATE OF status, delivered_qty ON public.production_batches FOR EACH ROW EXECUTE FUNCTION public.enforce_batch_delivery_qa();


--
-- Name: purchase_order_details master02_guard_details; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER master02_guard_details BEFORE INSERT OR DELETE OR UPDATE ON public.purchase_order_details FOR EACH ROW EXECUTE FUNCTION public.fn_master02_guard_details();


--
-- Name: purchase_orders master02_guard_header; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER master02_guard_header BEFORE INSERT OR UPDATE ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION public.fn_master02_guard_header();

ALTER TABLE public.purchase_orders DISABLE TRIGGER master02_guard_header;


--
-- Name: hnm_food_safety_incidents prevent_food_safety_incident_delete; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER prevent_food_safety_incident_delete BEFORE DELETE ON public.hnm_food_safety_incidents FOR EACH ROW EXECUTE FUNCTION public.fn_prevent_safety_record_delete();


--
-- Name: hnm_sop_assessments prevent_sop_assessment_delete; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER prevent_sop_assessment_delete BEFORE DELETE ON public.hnm_sop_assessments FOR EACH ROW EXECUTE FUNCTION public.fn_prevent_safety_record_delete();


--
-- Name: hnm_therapeutic_orders protect_delivered_therapeutic_order; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER protect_delivered_therapeutic_order BEFORE DELETE ON public.hnm_therapeutic_orders FOR EACH ROW EXECUTE FUNCTION public.protect_delivered_therapeutic_order();


--
-- Name: production_batches protect_therapeutic_batch; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER protect_therapeutic_batch BEFORE INSERT OR DELETE OR UPDATE ON public.production_batches FOR EACH ROW EXECUTE FUNCTION public.protect_therapeutic_batch();


--
-- Name: hnm_therapeutic_orders refresh_therapeutic_batch_target; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER refresh_therapeutic_batch_target AFTER DELETE OR UPDATE ON public.hnm_therapeutic_orders FOR EACH ROW EXECUTE FUNCTION public.refresh_therapeutic_batch_target();


--
-- Name: purchase_orders supplier_po_guard; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER supplier_po_guard BEFORE INSERT OR UPDATE OF status, supplier_id ON public.purchase_orders FOR EACH ROW EXECUTE FUNCTION public.fn_supplier_po_guard();

ALTER TABLE public.purchase_orders DISABLE TRIGGER supplier_po_guard;


--
-- Name: confidential_supplier_contracts supplier_price_position_guard; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER supplier_price_position_guard BEFORE INSERT OR DELETE OR UPDATE ON public.confidential_supplier_contracts FOR EACH ROW EXECUTE FUNCTION public.fn_guard_supplier_price_write();


--
-- Name: supplier_price_history supplier_price_position_guard; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER supplier_price_position_guard BEFORE INSERT OR DELETE OR UPDATE ON public.supplier_price_history FOR EACH ROW EXECUTE FUNCTION public.fn_guard_supplier_price_write();


--
-- Name: supplier_prices supplier_price_position_guard; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER supplier_price_position_guard BEFORE INSERT OR DELETE OR UPDATE ON public.supplier_prices FOR EACH ROW EXECUTE FUNCTION public.fn_guard_supplier_price_write();


--
-- Name: dishes sync_dish_names; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER sync_dish_names BEFORE INSERT OR UPDATE ON public.dishes FOR EACH ROW EXECUTE FUNCTION public.sync_dish_names();


--
-- Name: ingredients sync_ingredient_names; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER sync_ingredient_names BEFORE INSERT OR UPDATE ON public.ingredients FOR EACH ROW EXECUTE FUNCTION public.sync_ingredient_names();


--
-- Name: products sync_product_names; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER sync_product_names BEFORE INSERT OR UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.sync_product_names();


--
-- Name: hnm_therapeutic_orders sync_therapeutic_batch_status; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER sync_therapeutic_batch_status AFTER INSERT OR UPDATE OF status ON public.hnm_therapeutic_orders FOR EACH ROW EXECUTE FUNCTION public.sync_therapeutic_batch_status();


--
-- Name: purchase_orders validate_po_supplier_contract; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER validate_po_supplier_contract BEFORE UPDATE OF status ON public.purchase_orders FOR EACH ROW WHEN ((new.status = ANY (ARRAY['RECEIVED'::text, 'COMPLETED_IMPORT'::text, 'COMPLETED'::text]))) EXECUTE FUNCTION public.validate_po_supplier_contract();

ALTER TABLE public.purchase_orders DISABLE TRIGGER validate_po_supplier_contract;


--
-- Name: subscription tr_check_filters; Type: TRIGGER; Schema: realtime; Owner: supabase_realtime_admin
--

CREATE TRIGGER tr_check_filters BEFORE INSERT OR UPDATE ON realtime.subscription FOR EACH ROW EXECUTE FUNCTION realtime.subscription_check_filters();


--
-- Name: buckets enforce_bucket_name_length_trigger; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER enforce_bucket_name_length_trigger BEFORE INSERT OR UPDATE OF name ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_bucket_name_length();


--
-- Name: buckets enforce_versioning_status_transition; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER enforce_versioning_status_transition BEFORE UPDATE OF versioning_status ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_versioning_status_transition();


--
-- Name: buckets protect_active_lifecycle_states; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER protect_active_lifecycle_states BEFORE DELETE ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_active_lifecycle_states();


--
-- Name: buckets protect_bucket_control_insert; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER protect_bucket_control_insert BEFORE INSERT ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_bucket_control_columns('service_role');


--
-- Name: buckets protect_bucket_control_update; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER protect_bucket_control_update BEFORE UPDATE OF lifecycle_configuration, lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.protect_bucket_control_columns();


--
-- Name: buckets protect_bucket_control_update_role; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER protect_bucket_control_update_role AFTER UPDATE OF lifecycle_configuration, lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.enforce_bucket_lifecycle_service_role('service_role');


--
-- Name: buckets protect_buckets_delete; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER protect_buckets_delete BEFORE DELETE ON storage.buckets FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete();


--
-- Name: objects protect_objects_delete; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER protect_objects_delete BEFORE DELETE ON storage.objects FOR EACH STATEMENT EXECUTE FUNCTION storage.protect_delete();


--
-- Name: objects update_objects_updated_at; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER update_objects_updated_at BEFORE UPDATE ON storage.objects FOR EACH ROW EXECUTE FUNCTION storage.update_updated_at_column();


--
-- Name: buckets wake_lifecycle_on_policy_write; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER wake_lifecycle_on_policy_write AFTER INSERT OR UPDATE OF lifecycle_configuration_generation ON storage.buckets FOR EACH ROW EXECUTE FUNCTION storage.wake_lifecycle_state();


--
-- Name: buckets wake_lifecycle_on_versioning_enable; Type: TRIGGER; Schema: storage; Owner: supabase_storage_admin
--

CREATE TRIGGER wake_lifecycle_on_versioning_enable AFTER UPDATE OF versioning_status ON storage.buckets FOR EACH ROW WHEN ((new.lifecycle_configuration IS NOT NULL)) EXECUTE FUNCTION storage.wake_lifecycle_state();


--
-- Name: identities identities_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.identities
    ADD CONSTRAINT identities_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_amr_claims mfa_amr_claims_session_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_amr_claims
    ADD CONSTRAINT mfa_amr_claims_session_id_fkey FOREIGN KEY (session_id) REFERENCES auth.sessions(id) ON DELETE CASCADE;


--
-- Name: mfa_challenges mfa_challenges_auth_factor_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_challenges
    ADD CONSTRAINT mfa_challenges_auth_factor_id_fkey FOREIGN KEY (factor_id) REFERENCES auth.mfa_factors(id) ON DELETE CASCADE;


--
-- Name: mfa_factors mfa_factors_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_factors
    ADD CONSTRAINT mfa_factors_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_mfa_factor_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_mfa_factor_id_fkey FOREIGN KEY (mfa_factor_id) REFERENCES auth.mfa_factors(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_code_sets mfa_recovery_code_sets_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_recovery_code_sets
    ADD CONSTRAINT mfa_recovery_code_sets_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: mfa_recovery_codes mfa_recovery_codes_mfa_recovery_code_set_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.mfa_recovery_codes
    ADD CONSTRAINT mfa_recovery_codes_mfa_recovery_code_set_id_fkey FOREIGN KEY (mfa_recovery_code_set_id) REFERENCES auth.mfa_recovery_code_sets(id) ON DELETE CASCADE;


--
-- Name: oauth_authorizations oauth_authorizations_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_client_id_fkey FOREIGN KEY (client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: oauth_authorizations oauth_authorizations_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_authorizations
    ADD CONSTRAINT oauth_authorizations_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: oauth_consents oauth_consents_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_client_id_fkey FOREIGN KEY (client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: oauth_consents oauth_consents_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.oauth_consents
    ADD CONSTRAINT oauth_consents_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: one_time_tokens one_time_tokens_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.one_time_tokens
    ADD CONSTRAINT one_time_tokens_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: refresh_tokens refresh_tokens_session_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.refresh_tokens
    ADD CONSTRAINT refresh_tokens_session_id_fkey FOREIGN KEY (session_id) REFERENCES auth.sessions(id) ON DELETE CASCADE;


--
-- Name: saml_providers saml_providers_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.saml_providers
    ADD CONSTRAINT saml_providers_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: saml_relay_states saml_relay_states_flow_state_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_flow_state_id_fkey FOREIGN KEY (flow_state_id) REFERENCES auth.flow_state(id) ON DELETE CASCADE;


--
-- Name: saml_relay_states saml_relay_states_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.saml_relay_states
    ADD CONSTRAINT saml_relay_states_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_tokens scim_tokens_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.scim_tokens
    ADD CONSTRAINT scim_tokens_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_users scim_users_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: scim_users scim_users_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.scim_users
    ADD CONSTRAINT scim_users_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: sessions sessions_oauth_client_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_oauth_client_id_fkey FOREIGN KEY (oauth_client_id) REFERENCES auth.oauth_clients(id) ON DELETE CASCADE;


--
-- Name: sessions sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.sessions
    ADD CONSTRAINT sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: sso_domains sso_domains_sso_provider_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.sso_domains
    ADD CONSTRAINT sso_domains_sso_provider_id_fkey FOREIGN KEY (sso_provider_id) REFERENCES auth.sso_providers(id) ON DELETE CASCADE;


--
-- Name: webauthn_challenges webauthn_challenges_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.webauthn_challenges
    ADD CONSTRAINT webauthn_challenges_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: webauthn_credentials webauthn_credentials_user_id_fkey; Type: FK CONSTRAINT; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE ONLY auth.webauthn_credentials
    ADD CONSTRAINT webauthn_credentials_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: ccp_soft_gate_overrides ccp_soft_gate_overrides_authorized_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ccp_soft_gate_overrides
    ADD CONSTRAINT ccp_soft_gate_overrides_authorized_by_fkey FOREIGN KEY (authorized_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: ccp_soft_gate_overrides ccp_soft_gate_overrides_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ccp_soft_gate_overrides
    ADD CONSTRAINT ccp_soft_gate_overrides_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: dish_bom_items dish_bom_items_bom_version_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_items
    ADD CONSTRAINT dish_bom_items_bom_version_id_fkey FOREIGN KEY (bom_version_id) REFERENCES public.dish_bom_versions(id) ON DELETE RESTRICT;


--
-- Name: dish_bom_versions dish_bom_versions_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_versions
    ADD CONSTRAINT dish_bom_versions_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: dish_bom_versions dish_bom_versions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_versions
    ADD CONSTRAINT dish_bom_versions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: dish_bom_versions dish_bom_versions_dish_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.dish_bom_versions
    ADD CONSTRAINT dish_bom_versions_dish_id_fkey FOREIGN KEY (dish_id) REFERENCES public.dishes(id) ON DELETE RESTRICT;


--
-- Name: document_folders document_folders_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_folders
    ADD CONSTRAINT document_folders_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.document_folders(id) ON DELETE CASCADE;


--
-- Name: document_metadata document_metadata_folder_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.document_metadata
    ADD CONSTRAINT document_metadata_folder_id_fkey FOREIGN KEY (folder_id) REFERENCES public.document_folders(id) ON DELETE CASCADE;


--
-- Name: fefo_export_allocations fefo_export_allocations_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fefo_export_allocations
    ADD CONSTRAINT fefo_export_allocations_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.inventory_batches(id) ON DELETE RESTRICT;


--
-- Name: fefo_export_requests fefo_export_requests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fefo_export_requests
    ADD CONSTRAINT fefo_export_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: purchase_order_items fk_po_items_po; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT fk_po_items_po FOREIGN KEY (po_id) REFERENCES public.purchase_orders(po_id) ON DELETE CASCADE;


--
-- Name: purchase_order_items fk_po_items_product; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_order_items
    ADD CONSTRAINT fk_po_items_product FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: purchase_orders fk_po_supplier; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_orders
    ADD CONSTRAINT fk_po_supplier FOREIGN KEY (supplier_id) REFERENCES public.suppliers(supplier_id);


--
-- Name: hnm_aidet_evaluations hnm_aidet_evaluations_assessed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_aidet_evaluations
    ADD CONSTRAINT hnm_aidet_evaluations_assessed_by_fkey FOREIGN KEY (assessed_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_aidet_evaluations hnm_aidet_evaluations_scenario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_aidet_evaluations
    ADD CONSTRAINT hnm_aidet_evaluations_scenario_id_fkey FOREIGN KEY (scenario_id) REFERENCES public.hnm_training_catalog(id) ON DELETE RESTRICT;


--
-- Name: hnm_attendance hnm_attendance_shift_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_attendance
    ADD CONSTRAINT hnm_attendance_shift_id_fkey FOREIGN KEY (shift_id) REFERENCES public.shifts(shift_id) ON DELETE SET NULL;


--
-- Name: hnm_candidates hnm_candidates_campaign_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_candidates
    ADD CONSTRAINT hnm_candidates_campaign_id_fkey FOREIGN KEY (campaign_id) REFERENCES public.hnm_recruitment_campaigns(id) ON DELETE CASCADE;


--
-- Name: hnm_canteen_milestones hnm_canteen_milestones_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_canteen_milestones
    ADD CONSTRAINT hnm_canteen_milestones_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_canteen_pos_reconciliations hnm_canteen_pos_reconciliations_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_canteen_pos_reconciliations
    ADD CONSTRAINT hnm_canteen_pos_reconciliations_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_ccp_logs hnm_ccp_logs_production_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_ccp_logs
    ADD CONSTRAINT hnm_ccp_logs_production_batch_id_fkey FOREIGN KEY (production_batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: hnm_ccp_logs hnm_ccp_logs_recorded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_ccp_logs
    ADD CONSTRAINT hnm_ccp_logs_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: hnm_contract_addenda hnm_contract_addenda_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_contract_addenda
    ADD CONSTRAINT hnm_contract_addenda_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_csat_actions hnm_csat_actions_survey_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_actions
    ADD CONSTRAINT hnm_csat_actions_survey_id_fkey FOREIGN KEY (survey_id) REFERENCES public.hnm_csat_surveys(id) ON DELETE RESTRICT;


--
-- Name: hnm_csat_actions hnm_csat_actions_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_actions
    ADD CONSTRAINT hnm_csat_actions_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_csat_corrections hnm_csat_corrections_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_corrections
    ADD CONSTRAINT hnm_csat_corrections_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_csat_corrections hnm_csat_corrections_survey_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_corrections
    ADD CONSTRAINT hnm_csat_corrections_survey_id_fkey FOREIGN KEY (survey_id) REFERENCES public.hnm_csat_surveys(id) ON DELETE RESTRICT;


--
-- Name: hnm_csat_surveys hnm_csat_surveys_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_csat_surveys
    ADD CONSTRAINT hnm_csat_surveys_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_cost_actions hnm_food_cost_actions_report_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_actions
    ADD CONSTRAINT hnm_food_cost_actions_report_id_fkey FOREIGN KEY (report_id) REFERENCES public.hnm_food_cost_reports(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_cost_rca_submissions hnm_food_cost_rca_submissions_report_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_rca_submissions
    ADD CONSTRAINT hnm_food_cost_rca_submissions_report_id_fkey FOREIGN KEY (report_id) REFERENCES public.hnm_food_cost_reports(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_cost_rca_submissions hnm_food_cost_rca_submissions_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_rca_submissions
    ADD CONSTRAINT hnm_food_cost_rca_submissions_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_cost_reports hnm_food_cost_reports_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_cost_reports
    ADD CONSTRAINT hnm_food_cost_reports_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_safety_alerts hnm_food_safety_alerts_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_alerts
    ADD CONSTRAINT hnm_food_safety_alerts_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.hnm_food_safety_incidents(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_safety_incident_updates hnm_food_safety_incident_updates_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incident_updates
    ADD CONSTRAINT hnm_food_safety_incident_updates_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_safety_incident_updates hnm_food_safety_incident_updates_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incident_updates
    ADD CONSTRAINT hnm_food_safety_incident_updates_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.hnm_food_safety_incidents(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_safety_incidents hnm_food_safety_incidents_archived_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incidents
    ADD CONSTRAINT hnm_food_safety_incidents_archived_by_fkey FOREIGN KEY (archived_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_safety_incidents hnm_food_safety_incidents_rca_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incidents
    ADD CONSTRAINT hnm_food_safety_incidents_rca_submitted_by_fkey FOREIGN KEY (rca_submitted_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_safety_incidents hnm_food_safety_incidents_reported_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_incidents
    ADD CONSTRAINT hnm_food_safety_incidents_reported_by_fkey FOREIGN KEY (reported_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_food_safety_logs hnm_food_safety_logs_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_food_safety_logs
    ADD CONSTRAINT hnm_food_safety_logs_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_inventory_transactions hnm_inventory_transactions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_inventory_transactions
    ADD CONSTRAINT hnm_inventory_transactions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);


--
-- Name: hnm_inventory_transactions hnm_inventory_transactions_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_inventory_transactions
    ADD CONSTRAINT hnm_inventory_transactions_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE CASCADE;


--
-- Name: hnm_inventory_transactions hnm_inventory_transactions_supplier_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_inventory_transactions
    ADD CONSTRAINT hnm_inventory_transactions_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES public.suppliers(supplier_id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: hnm_management_report_changes hnm_management_report_changes_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_management_report_changes
    ADD CONSTRAINT hnm_management_report_changes_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_management_report_changes hnm_management_report_changes_original_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_management_report_changes
    ADD CONSTRAINT hnm_management_report_changes_original_id_fkey FOREIGN KEY (original_id) REFERENCES public.hnm_management_reports(id) ON DELETE RESTRICT;


--
-- Name: hnm_management_report_changes hnm_management_report_changes_replacement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_management_report_changes
    ADD CONSTRAINT hnm_management_report_changes_replacement_id_fkey FOREIGN KEY (replacement_id) REFERENCES public.hnm_management_reports(id) ON DELETE RESTRICT;


--
-- Name: hnm_management_reports hnm_management_reports_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_management_reports
    ADD CONSTRAINT hnm_management_reports_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_pos_device_credentials hnm_pos_device_credentials_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_pos_device_credentials
    ADD CONSTRAINT hnm_pos_device_credentials_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.hnm_pos_devices(id) ON DELETE RESTRICT;


--
-- Name: hnm_pos_device_credentials hnm_pos_device_credentials_enrolled_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_pos_device_credentials
    ADD CONSTRAINT hnm_pos_device_credentials_enrolled_by_fkey FOREIGN KEY (enrolled_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_pos_device_sync_status hnm_pos_device_sync_status_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_pos_device_sync_status
    ADD CONSTRAINT hnm_pos_device_sync_status_device_id_fkey FOREIGN KEY (device_id) REFERENCES public.hnm_pos_devices(id) ON DELETE RESTRICT;


--
-- Name: hnm_pos_devices hnm_pos_devices_registered_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_pos_devices
    ADD CONSTRAINT hnm_pos_devices_registered_by_fkey FOREIGN KEY (registered_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_sop_assessments hnm_sop_assessments_archived_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_sop_assessments
    ADD CONSTRAINT hnm_sop_assessments_archived_by_fkey FOREIGN KEY (archived_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_sop_assessments hnm_sop_assessments_assessed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_sop_assessments
    ADD CONSTRAINT hnm_sop_assessments_assessed_by_fkey FOREIGN KEY (assessed_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_sop_provisional_approvals hnm_sop_provisional_approvals_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_sop_provisional_approvals
    ADD CONSTRAINT hnm_sop_provisional_approvals_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_sop_provisional_approvals hnm_sop_provisional_approvals_assessment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_sop_provisional_approvals
    ADD CONSTRAINT hnm_sop_provisional_approvals_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES public.hnm_sop_assessments(id) ON DELETE RESTRICT;


--
-- Name: hnm_stocktake_audit_logs hnm_stocktake_audit_logs_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_audit_logs
    ADD CONSTRAINT hnm_stocktake_audit_logs_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_stocktake_audit_logs hnm_stocktake_audit_logs_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_audit_logs
    ADD CONSTRAINT hnm_stocktake_audit_logs_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.hnm_stocktake_sessions(id) ON DELETE RESTRICT;


--
-- Name: hnm_stocktake_lines hnm_stocktake_lines_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_lines
    ADD CONSTRAINT hnm_stocktake_lines_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.inventory_batches(id) ON DELETE RESTRICT;


--
-- Name: hnm_stocktake_lines hnm_stocktake_lines_counted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_lines
    ADD CONSTRAINT hnm_stocktake_lines_counted_by_fkey FOREIGN KEY (counted_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_stocktake_lines hnm_stocktake_lines_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_lines
    ADD CONSTRAINT hnm_stocktake_lines_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.hnm_stocktake_sessions(id) ON DELETE RESTRICT;


--
-- Name: hnm_stocktake_sessions hnm_stocktake_sessions_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_sessions
    ADD CONSTRAINT hnm_stocktake_sessions_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES auth.users(id);


--
-- Name: hnm_stocktake_sessions hnm_stocktake_sessions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_sessions
    ADD CONSTRAINT hnm_stocktake_sessions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_stocktake_sessions hnm_stocktake_sessions_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_stocktake_sessions
    ADD CONSTRAINT hnm_stocktake_sessions_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES auth.users(id);


--
-- Name: hnm_storage_checks hnm_storage_checks_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_checks
    ADD CONSTRAINT hnm_storage_checks_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_storage_incident_assignments hnm_storage_incident_assignments_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_incident_assignments
    ADD CONSTRAINT hnm_storage_incident_assignments_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_storage_incident_assignments hnm_storage_incident_assignments_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_incident_assignments
    ADD CONSTRAINT hnm_storage_incident_assignments_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.hnm_storage_incidents(id) ON DELETE RESTRICT;


--
-- Name: hnm_storage_incidents hnm_storage_incidents_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_storage_incidents
    ADD CONSTRAINT hnm_storage_incidents_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_supplier_assessments hnm_supplier_assessments_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_assessments
    ADD CONSTRAINT hnm_supplier_assessments_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_supplier_ncr hnm_supplier_ncr_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_ncr
    ADD CONSTRAINT hnm_supplier_ncr_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_supplier_price_positions hnm_supplier_price_positions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_supplier_price_positions
    ADD CONSTRAINT hnm_supplier_price_positions_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_therapeutic_orders hnm_therapeutic_orders_production_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_therapeutic_orders
    ADD CONSTRAINT hnm_therapeutic_orders_production_batch_id_fkey FOREIGN KEY (production_batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: hnm_three_step_inspections hnm_three_step_inspections_production_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_three_step_inspections
    ADD CONSTRAINT hnm_three_step_inspections_production_batch_id_fkey FOREIGN KEY (production_batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: hnm_three_step_inspections hnm_three_step_inspections_thaw_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_three_step_inspections
    ADD CONSTRAINT hnm_three_step_inspections_thaw_log_id_fkey FOREIGN KEY (thaw_log_id) REFERENCES public.hnm_food_safety_logs(id) ON DELETE RESTRICT;


--
-- Name: hnm_training_catalog_changes hnm_training_catalog_changes_actor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_training_catalog_changes
    ADD CONSTRAINT hnm_training_catalog_changes_actor_id_fkey FOREIGN KEY (actor_id) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_training_catalog_changes hnm_training_catalog_changes_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_training_catalog_changes
    ADD CONSTRAINT hnm_training_catalog_changes_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.hnm_training_catalog(id) ON DELETE RESTRICT;


--
-- Name: hnm_training_catalog hnm_training_catalog_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_training_catalog
    ADD CONSTRAINT hnm_training_catalog_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_violations hnm_violations_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_violations
    ADD CONSTRAINT hnm_violations_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.hnm_staffs(id) ON DELETE CASCADE;


--
-- Name: hnm_visual_a1_scores hnm_visual_a1_scores_assessed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_a1_scores
    ADD CONSTRAINT hnm_visual_a1_scores_assessed_by_fkey FOREIGN KEY (assessed_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_visual_quiz_attempts hnm_visual_quiz_attempts_assessed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_quiz_attempts
    ADD CONSTRAINT hnm_visual_quiz_attempts_assessed_by_fkey FOREIGN KEY (assessed_by) REFERENCES auth.users(id);


--
-- Name: hnm_visual_quiz_changes hnm_visual_quiz_changes_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_quiz_changes
    ADD CONSTRAINT hnm_visual_quiz_changes_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);


--
-- Name: hnm_visual_quiz_questions hnm_visual_quiz_questions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_visual_quiz_questions
    ADD CONSTRAINT hnm_visual_quiz_questions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);


--
-- Name: hnm_waste_archive_log hnm_waste_archive_log_archived_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_waste_archive_log
    ADD CONSTRAINT hnm_waste_archive_log_archived_by_fkey FOREIGN KEY (archived_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_waste_archive_log hnm_waste_archive_log_waste_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_waste_archive_log
    ADD CONSTRAINT hnm_waste_archive_log_waste_id_fkey FOREIGN KEY (waste_id) REFERENCES public.waste_records(id) ON DELETE RESTRICT;


--
-- Name: hnm_waste_revisions hnm_waste_revisions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_waste_revisions
    ADD CONSTRAINT hnm_waste_revisions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: hnm_waste_revisions hnm_waste_revisions_waste_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.hnm_waste_revisions
    ADD CONSTRAINT hnm_waste_revisions_waste_id_fkey FOREIGN KEY (waste_id) REFERENCES public.waste_records(id) ON DELETE RESTRICT;


--
-- Name: ingredient_receipt_requests ingredient_receipt_requests_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ingredient_receipt_requests
    ADD CONSTRAINT ingredient_receipt_requests_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.inventory_batches(id) ON DELETE RESTRICT;


--
-- Name: ingredient_receipt_requests ingredient_receipt_requests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.ingredient_receipt_requests
    ADD CONSTRAINT ingredient_receipt_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: inventory_batches inventory_batches_source_po_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.inventory_batches
    ADD CONSTRAINT inventory_batches_source_po_id_fkey FOREIGN KEY (source_po_id) REFERENCES public.purchase_orders(po_id) ON DELETE RESTRICT;


--
-- Name: production_batches production_batches_therapeutic_recipe_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.production_batches
    ADD CONSTRAINT production_batches_therapeutic_recipe_id_fkey FOREIGN KEY (therapeutic_recipe_id) REFERENCES public.dishes(id) ON DELETE RESTRICT;


--
-- Name: purchase_order_details purchase_order_details_po_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.purchase_order_details
    ADD CONSTRAINT purchase_order_details_po_id_fkey FOREIGN KEY (po_id) REFERENCES public.purchase_orders(po_id);


--
-- Name: sabl_delivery_actions sabl_delivery_actions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_actions
    ADD CONSTRAINT sabl_delivery_actions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: sabl_delivery_actions sabl_delivery_actions_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_actions
    ADD CONSTRAINT sabl_delivery_actions_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.hnm_therapeutic_orders(id) ON DELETE RESTRICT;


--
-- Name: sabl_delivery_incidents sabl_delivery_incidents_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_incidents
    ADD CONSTRAINT sabl_delivery_incidents_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: sabl_delivery_incidents sabl_delivery_incidents_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_incidents
    ADD CONSTRAINT sabl_delivery_incidents_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: sabl_delivery_incidents sabl_delivery_incidents_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_incidents
    ADD CONSTRAINT sabl_delivery_incidents_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.hnm_therapeutic_orders(id) ON DELETE RESTRICT;


--
-- Name: sabl_delivery_records sabl_delivery_records_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_records
    ADD CONSTRAINT sabl_delivery_records_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: sabl_delivery_records sabl_delivery_records_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sabl_delivery_records
    ADD CONSTRAINT sabl_delivery_records_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.hnm_therapeutic_orders(id) ON DELETE RESTRICT;


--
-- Name: sales_transactions sales_transactions_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sales_transactions
    ADD CONSTRAINT sales_transactions_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);


--
-- Name: sales_transactions sales_transactions_pos_device_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.sales_transactions
    ADD CONSTRAINT sales_transactions_pos_device_id_fkey FOREIGN KEY (pos_device_id) REFERENCES public.hnm_pos_devices(id) ON DELETE RESTRICT;


--
-- Name: shifts shifts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.shifts
    ADD CONSTRAINT shifts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: stock_exports stock_exports_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.stock_exports
    ADD CONSTRAINT stock_exports_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);


--
-- Name: supplier_payables supplier_payables_po_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.supplier_payables
    ADD CONSTRAINT supplier_payables_po_id_fkey FOREIGN KEY (po_id) REFERENCES public.purchase_orders(po_id) ON DELETE RESTRICT;


--
-- Name: therapeutic_bom_exports therapeutic_bom_exports_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_bom_exports
    ADD CONSTRAINT therapeutic_bom_exports_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: therapeutic_bom_exports therapeutic_bom_exports_bom_version_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_bom_exports
    ADD CONSTRAINT therapeutic_bom_exports_bom_version_id_fkey FOREIGN KEY (bom_version_id) REFERENCES public.dish_bom_versions(id) ON DELETE RESTRICT;


--
-- Name: therapeutic_bom_exports therapeutic_bom_exports_status_request_key_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_bom_exports
    ADD CONSTRAINT therapeutic_bom_exports_status_request_key_fkey FOREIGN KEY (status_request_key) REFERENCES public.therapeutic_status_requests(idempotency_key) ON DELETE RESTRICT;


--
-- Name: therapeutic_delivery_requests therapeutic_delivery_requests_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_delivery_requests
    ADD CONSTRAINT therapeutic_delivery_requests_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: therapeutic_delivery_requests therapeutic_delivery_requests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_delivery_requests
    ADD CONSTRAINT therapeutic_delivery_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: therapeutic_status_requests therapeutic_status_requests_batch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_status_requests
    ADD CONSTRAINT therapeutic_status_requests_batch_id_fkey FOREIGN KEY (batch_id) REFERENCES public.production_batches(batch_id) ON DELETE RESTRICT;


--
-- Name: therapeutic_status_requests therapeutic_status_requests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.therapeutic_status_requests
    ADD CONSTRAINT therapeutic_status_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE RESTRICT;


--
-- Name: user_roles user_roles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: waste_records waste_records_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.waste_records
    ADD CONSTRAINT waste_records_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);


--
-- Name: waste_records waste_records_product_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.waste_records
    ADD CONSTRAINT waste_records_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id) ON UPDATE CASCADE ON DELETE SET NULL;


--
-- Name: bucket_lifecycle_states bucket_lifecycle_states_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.bucket_lifecycle_states
    ADD CONSTRAINT bucket_lifecycle_states_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id) ON DELETE CASCADE;


--
-- Name: objects objects_bucketId_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.objects
    ADD CONSTRAINT "objects_bucketId_fkey" FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads s3_multipart_uploads_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.s3_multipart_uploads
    ADD CONSTRAINT s3_multipart_uploads_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets(id);


--
-- Name: s3_multipart_uploads_parts s3_multipart_uploads_parts_upload_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.s3_multipart_uploads_parts
    ADD CONSTRAINT s3_multipart_uploads_parts_upload_id_fkey FOREIGN KEY (upload_id) REFERENCES storage.s3_multipart_uploads(id) ON DELETE CASCADE;


--
-- Name: vector_indexes vector_indexes_bucket_id_fkey; Type: FK CONSTRAINT; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE ONLY storage.vector_indexes
    ADD CONSTRAINT vector_indexes_bucket_id_fkey FOREIGN KEY (bucket_id) REFERENCES storage.buckets_vectors(id);


--
-- Name: audit_log_entries; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.audit_log_entries ENABLE ROW LEVEL SECURITY;

--
-- Name: flow_state; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.flow_state ENABLE ROW LEVEL SECURITY;

--
-- Name: identities; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.identities ENABLE ROW LEVEL SECURITY;

--
-- Name: instances; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.instances ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_amr_claims; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.mfa_amr_claims ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_challenges; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.mfa_challenges ENABLE ROW LEVEL SECURITY;

--
-- Name: mfa_factors; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.mfa_factors ENABLE ROW LEVEL SECURITY;

--
-- Name: one_time_tokens; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.one_time_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: refresh_tokens; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.refresh_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: saml_providers; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.saml_providers ENABLE ROW LEVEL SECURITY;

--
-- Name: saml_relay_states; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.saml_relay_states ENABLE ROW LEVEL SECURITY;

--
-- Name: schema_migrations; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.schema_migrations ENABLE ROW LEVEL SECURITY;

--
-- Name: sessions; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: sso_domains; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.sso_domains ENABLE ROW LEVEL SECURITY;

--
-- Name: sso_providers; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.sso_providers ENABLE ROW LEVEL SECURITY;

--
-- Name: users; Type: ROW SECURITY; Schema: auth; Owner: supabase_auth_admin
--

ALTER TABLE auth.users ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_candidates Allow all auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow all auth" ON public.hnm_candidates TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_recruitment_campaigns Allow all auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow all auth" ON public.hnm_recruitment_campaigns TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_staff_profiles Allow all for auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow all for auth" ON public.hnm_staff_profiles TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_correspondences Allow all for test; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow all for test" ON public.hnm_correspondences USING (true) WITH CHECK (true);


--
-- Name: dishes Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.dishes TO authenticated USING (true) WITH CHECK (true);


--
-- Name: document_folders Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.document_folders TO authenticated USING (true) WITH CHECK (true);


--
-- Name: document_lines Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.document_lines TO authenticated USING (true) WITH CHECK (true);


--
-- Name: document_metadata Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.document_metadata TO authenticated USING (true) WITH CHECK (true);


--
-- Name: document_sequences Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.document_sequences TO authenticated USING (true) WITH CHECK (true);


--
-- Name: documents Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.documents TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_aidet_evaluations Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_aidet_evaluations TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_approval_requests Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_approval_requests TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_attendance Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_attendance TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_audit_logs Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_audit_logs TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_candidates Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_candidates TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_canteen_milestones Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_canteen_milestones TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_canteen_pos_reconciliations Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_canteen_pos_reconciliations TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_canteen_shifts Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_canteen_shifts TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_ccp_logs Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_ccp_logs TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_contract_addenda Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_contract_addenda TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_contracts Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_contracts TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_correspondences Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_correspondences TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_csat_actions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_csat_actions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_csat_corrections Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_csat_corrections TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_csat_surveys Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_csat_surveys TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_daily_menus Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_daily_menus TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_departments Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_departments TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_diets Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_diets TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_dish_bom Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_dish_bom TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_dish_boms Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_dish_boms TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_dishes Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_dishes TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_distribution_history Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_distribution_history TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_distribution_logs Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_distribution_logs TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_documents_repository Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_documents_repository TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_food_cost_actions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_food_cost_actions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_food_cost_rca_submissions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_food_cost_rca_submissions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_food_cost_reports Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_food_cost_reports TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_food_safety_alerts Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_food_safety_alerts TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_food_safety_incident_updates Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_food_safety_incident_updates TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_food_safety_incidents Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_food_safety_incidents TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_food_safety_logs Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_food_safety_logs TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_incidents Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_incidents TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_inventory_transactions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_inventory_transactions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_management_report_changes Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_management_report_changes TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_management_reports Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_management_reports TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_meal_distributions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_meal_distributions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_menu_items Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_menu_items TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_menus Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_menus TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_payroll Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_payroll TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_payrolls Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_payrolls TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_pos_device_credentials Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_pos_device_credentials TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_pos_device_sync_status Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_pos_device_sync_status TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_pos_devices Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_pos_devices TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_pos_orders Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_pos_orders TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_products Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_products TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_recruitment_campaigns Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_recruitment_campaigns TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_salary_scales Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_salary_scales TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_sop_assessments Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_sop_assessments TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_sop_provisional_approvals Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_sop_provisional_approvals TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_staff_profiles Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_staff_profiles TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_staffs Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_staffs TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_stocktake_audit_logs Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_stocktake_audit_logs TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_stocktake_lines Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_stocktake_lines TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_stocktake_sessions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_stocktake_sessions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_storage_checks Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_storage_checks TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_storage_incident_assignments Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_storage_incident_assignments TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_storage_incidents Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_storage_incidents TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_supplier_assessments Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_supplier_assessments TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_supplier_ncr Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_supplier_ncr TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_supplier_price_positions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_supplier_price_positions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_surveys Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_surveys TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_therapeutic_orders Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_therapeutic_orders TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_three_step_inspections Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_three_step_inspections TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_training_catalog Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_training_catalog TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_training_catalog_changes Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_training_catalog_changes TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_violations Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_violations TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_visual_a1_scores Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_visual_a1_scores TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_visual_quiz_attempts Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_visual_quiz_attempts TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_visual_quiz_changes Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_visual_quiz_changes TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_visual_quiz_questions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_visual_quiz_questions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_waste_archive_log Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_waste_archive_log TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_waste_revisions Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.hnm_waste_revisions TO authenticated USING (true) WITH CHECK (true);


--
-- Name: ingredients Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.ingredients TO authenticated USING (true) WITH CHECK (true);


--
-- Name: staff Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.staff TO authenticated USING (true) WITH CHECK (true);


--
-- Name: supplier_payments Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.supplier_payments TO authenticated USING (true) WITH CHECK (true);


--
-- Name: suppliers Allow auth; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth" ON public.suppliers TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_surveys Allow auth read survey; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth read survey" ON public.hnm_surveys FOR SELECT TO authenticated USING (true);


--
-- Name: hnm_surveys Allow auth update survey; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow auth update survey" ON public.hnm_surveys FOR UPDATE TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_contracts Allow authenticated insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow authenticated insert" ON public.hnm_contracts FOR INSERT TO authenticated WITH CHECK (true);


--
-- Name: hnm_inventory_transactions Allow authenticated insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow authenticated insert" ON public.hnm_inventory_transactions FOR INSERT TO authenticated WITH CHECK (true);


--
-- Name: supplier_payments Allow authenticated insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow authenticated insert" ON public.supplier_payments FOR INSERT TO authenticated WITH CHECK (true);


--
-- Name: hnm_contracts Allow authenticated read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow authenticated read" ON public.hnm_contracts FOR SELECT TO authenticated USING (true);


--
-- Name: hnm_inventory_transactions Allow authenticated read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow authenticated read" ON public.hnm_inventory_transactions FOR SELECT TO authenticated USING (true);


--
-- Name: supplier_payments Allow authenticated read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow authenticated read" ON public.supplier_payments FOR SELECT TO authenticated USING (true);


--
-- Name: hnm_surveys Allow public insert survey; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Allow public insert survey" ON public.hnm_surveys FOR INSERT TO authenticated, anon WITH CHECK (true);


--
-- Name: accounting_locks; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.accounting_locks ENABLE ROW LEVEL SECURITY;

--
-- Name: accounting_periods; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.accounting_periods ENABLE ROW LEVEL SECURITY;

--
-- Name: accounting_locks admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.accounting_locks TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: accounting_periods admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.accounting_periods TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: branches admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.branches TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: daily_operating_costs admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.daily_operating_costs TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: document_lines admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.document_lines TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: document_sequences admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.document_sequences TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: documents admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.documents TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: outbox_events admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.outbox_events TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: purchase_order_details admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.purchase_order_details TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: purchase_orders admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.purchase_orders TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: supplier_price_history admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.supplier_price_history TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: supplier_prices admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.supplier_prices TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: users admin_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY admin_write ON public.users TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: hnm_aidet_evaluations aidet_evaluations_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY aidet_evaluations_read ON public.hnm_aidet_evaluations FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));


--
-- Name: hnm_dish_boms allow_all_hnm_dish_boms; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY allow_all_hnm_dish_boms ON public.hnm_dish_boms TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text]))) WITH CHECK ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: hnm_therapeutic_orders allow_delete_therapeutic_orders; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY allow_delete_therapeutic_orders ON public.hnm_therapeutic_orders FOR DELETE TO authenticated USING (true);


--
-- Name: hnm_therapeutic_orders allow_insert_therapeutic_orders; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY allow_insert_therapeutic_orders ON public.hnm_therapeutic_orders FOR INSERT TO authenticated WITH CHECK (true);


--
-- Name: hnm_documents_repository allow_read_documents; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY allow_read_documents ON public.hnm_documents_repository FOR SELECT TO authenticated USING (true);


--
-- Name: hnm_therapeutic_orders allow_select_therapeutic_orders; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY allow_select_therapeutic_orders ON public.hnm_therapeutic_orders FOR SELECT TO authenticated USING (true);


--
-- Name: hnm_therapeutic_orders allow_update_therapeutic_orders; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY allow_update_therapeutic_orders ON public.hnm_therapeutic_orders FOR UPDATE TO authenticated USING (true);


--
-- Name: hnm_documents_repository allow_write_documents; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY allow_write_documents ON public.hnm_documents_repository TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: audit_logs_default audit_logs_admin_read_default; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY audit_logs_admin_read_default ON public.audit_logs_default FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: audit_logs_default; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.audit_logs_default ENABLE ROW LEVEL SECURITY;

--
-- Name: accounting_locks authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.accounting_locks FOR SELECT TO authenticated USING (true);


--
-- Name: accounting_periods authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.accounting_periods FOR SELECT TO authenticated USING (true);


--
-- Name: branches authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.branches FOR SELECT TO authenticated USING (true);


--
-- Name: daily_operating_costs authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.daily_operating_costs FOR SELECT TO authenticated USING (true);


--
-- Name: document_lines authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.document_lines FOR SELECT TO authenticated USING (true);


--
-- Name: document_sequences authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.document_sequences FOR SELECT TO authenticated USING (true);


--
-- Name: documents authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.documents FOR SELECT TO authenticated USING (true);


--
-- Name: hnm_pos_orders authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.hnm_pos_orders FOR SELECT TO authenticated USING (true);


--
-- Name: outbox_events authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.outbox_events FOR SELECT TO authenticated USING (true);


--
-- Name: purchase_order_details authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.purchase_order_details FOR SELECT TO authenticated USING (true);


--
-- Name: purchase_orders authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.purchase_orders FOR SELECT TO authenticated USING (true);


--
-- Name: supplier_price_history authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.supplier_price_history FOR SELECT TO authenticated USING (true);


--
-- Name: supplier_prices authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.supplier_prices FOR SELECT TO authenticated USING (true);


--
-- Name: users authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY authenticated_read ON public.users FOR SELECT TO authenticated USING (true);


--
-- Name: branches; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_canteen_milestones canteen_milestones_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY canteen_milestones_read ON public.hnm_canteen_milestones FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: hnm_canteen_pos_reconciliations canteen_reconciliation_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY canteen_reconciliation_read ON public.hnm_canteen_pos_reconciliations FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text])));


--
-- Name: ccp_soft_gate_overrides ccp_overrides_authorized_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY ccp_overrides_authorized_read ON public.ccp_soft_gate_overrides FOR SELECT TO authenticated USING ((COALESCE(public.get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: ccp_soft_gate_overrides; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.ccp_soft_gate_overrides ENABLE ROW LEVEL SECURITY;

--
-- Name: confidential_supplier_contracts; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.confidential_supplier_contracts ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_csat_actions csat_action_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY csat_action_read ON public.hnm_csat_actions FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));


--
-- Name: hnm_csat_surveys csat_survey_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY csat_survey_read ON public.hnm_csat_surveys FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));


--
-- Name: daily_operating_costs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.daily_operating_costs ENABLE ROW LEVEL SECURITY;

--
-- Name: dish_bom_items; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.dish_bom_items ENABLE ROW LEVEL SECURITY;

--
-- Name: dish_bom_items dish_bom_items_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY dish_bom_items_read ON public.dish_bom_items FOR SELECT TO authenticated USING (true);


--
-- Name: dish_bom_versions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.dish_bom_versions ENABLE ROW LEVEL SECURITY;

--
-- Name: dish_bom_versions dish_bom_versions_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY dish_bom_versions_read ON public.dish_bom_versions FOR SELECT TO authenticated USING (true);


--
-- Name: dishes; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.dishes ENABLE ROW LEVEL SECURITY;

--
-- Name: dishes dishes_read_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY dishes_read_authenticated ON public.dishes FOR SELECT TO authenticated USING (true);


--
-- Name: dishes dishes_write_admin; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY dishes_write_admin ON public.dishes TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: document_folders; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.document_folders ENABLE ROW LEVEL SECURITY;

--
-- Name: document_lines; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.document_lines ENABLE ROW LEVEL SECURITY;

--
-- Name: document_metadata; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.document_metadata ENABLE ROW LEVEL SECURITY;

--
-- Name: document_sequences; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.document_sequences ENABLE ROW LEVEL SECURITY;

--
-- Name: documents; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

--
-- Name: fefo_export_allocations; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.fefo_export_allocations ENABLE ROW LEVEL SECURITY;

--
-- Name: fefo_export_requests; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.fefo_export_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: confidential_supplier_contracts finance_contract_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_contract_read ON public.confidential_supplier_contracts FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_cost_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_cost_insert ON public.daily_operating_costs FOR INSERT TO authenticated WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_cost_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_cost_select ON public.daily_operating_costs FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_cost_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_cost_update ON public.daily_operating_costs FOR UPDATE TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_forward_490_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_insert ON public.daily_operating_costs FOR INSERT TO authenticated WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_payrolls finance_forward_490_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_insert ON public.hnm_payrolls FOR INSERT TO authenticated WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: confidential_supplier_contracts finance_forward_490_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_select ON public.confidential_supplier_contracts FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_forward_490_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_select ON public.daily_operating_costs FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_canteen_pos_reconciliations finance_forward_490_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_select ON public.hnm_canteen_pos_reconciliations FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_payrolls finance_forward_490_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_select ON public.hnm_payrolls FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: purchase_order_details finance_forward_490_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_select ON public.purchase_order_details FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: purchase_orders finance_forward_490_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_select ON public.purchase_orders FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: supplier_payables finance_forward_490_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_select ON public.supplier_payables FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_forward_490_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_update ON public.daily_operating_costs FOR UPDATE TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_payrolls finance_forward_490_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_490_update ON public.hnm_payrolls FOR UPDATE TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_forward_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_insert ON public.daily_operating_costs FOR INSERT TO authenticated WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_payrolls finance_forward_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_insert ON public.hnm_payrolls FOR INSERT TO authenticated WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: confidential_supplier_contracts finance_forward_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_select ON public.confidential_supplier_contracts FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_forward_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_select ON public.daily_operating_costs FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_payrolls finance_forward_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_select ON public.hnm_payrolls FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: purchase_order_details finance_forward_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_select ON public.purchase_order_details FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: purchase_orders finance_forward_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_select ON public.purchase_orders FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: supplier_payables finance_forward_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_select ON public.supplier_payables FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: daily_operating_costs finance_forward_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_update ON public.daily_operating_costs FOR UPDATE TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_payrolls finance_forward_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_forward_update ON public.hnm_payrolls FOR UPDATE TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: supplier_payables finance_payables_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_payables_read ON public.supplier_payables FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_payrolls finance_payroll_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_payroll_insert ON public.hnm_payrolls FOR INSERT TO authenticated WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_salary_scales finance_payroll_scale_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_payroll_scale_insert ON public.hnm_salary_scales FOR INSERT TO authenticated WITH CHECK (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'FINANCE'::text)));


--
-- Name: hnm_salary_scales finance_payroll_scale_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_payroll_scale_update ON public.hnm_salary_scales FOR UPDATE TO authenticated USING (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'FINANCE'::text))) WITH CHECK (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'FINANCE'::text)));


--
-- Name: hnm_payrolls finance_payroll_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_payroll_select ON public.hnm_payrolls FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_attendance finance_payroll_source_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_payroll_source_read ON public.hnm_attendance FOR SELECT TO authenticated USING (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'FINANCE'::text)));


--
-- Name: hnm_salary_scales finance_payroll_source_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_payroll_source_read ON public.hnm_salary_scales FOR SELECT TO authenticated USING (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'FINANCE'::text)));


--
-- Name: hnm_payrolls finance_payroll_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_payroll_update ON public.hnm_payrolls FOR UPDATE TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_canteen_pos_reconciliations finance_reconciliation_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY finance_reconciliation_read ON public.hnm_canteen_pos_reconciliations FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'FINANCE'::text));


--
-- Name: hnm_food_cost_actions food_cost_actions_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY food_cost_actions_read ON public.hnm_food_cost_actions FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: hnm_food_cost_rca_submissions food_cost_rca_admin_bod; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY food_cost_rca_admin_bod ON public.hnm_food_cost_rca_submissions FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: hnm_food_cost_reports food_cost_reports_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY food_cost_reports_read ON public.hnm_food_cost_reports FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: hnm_food_safety_logs food_safety_log_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY food_safety_log_read ON public.hnm_food_safety_logs FOR SELECT TO authenticated USING ((COALESCE(public.get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: hnm_aidet_evaluations; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_aidet_evaluations ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_approval_requests; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_approval_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_attendance; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_attendance ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_audit_logs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_audit_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_candidates; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_candidates ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_canteen_milestones; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_canteen_milestones ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_canteen_pos_reconciliations; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_canteen_pos_reconciliations ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_canteen_shifts; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_canteen_shifts ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_ccp_logs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_ccp_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_contract_addenda; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_contract_addenda ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_contract_addenda hnm_contract_addenda_admin_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY hnm_contract_addenda_admin_read ON public.hnm_contract_addenda FOR SELECT TO authenticated USING (((auth.uid() IS NOT NULL) AND (COALESCE(public.get_user_role(auth.uid()), ''::text) = 'ADMIN'::text)));


--
-- Name: hnm_contracts; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_contracts ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_correspondences; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_correspondences ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_csat_actions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_csat_actions ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_csat_corrections; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_csat_corrections ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_csat_surveys; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_csat_surveys ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_daily_menus; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_daily_menus ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_departments; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_departments ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_diets; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_diets ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_dish_bom; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_dish_bom ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_dish_boms; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_dish_boms ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_dishes; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_dishes ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_distribution_history; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_distribution_history ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_distribution_logs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_distribution_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_documents_repository; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_documents_repository ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_food_cost_actions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_food_cost_actions ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_food_cost_rca_submissions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_food_cost_rca_submissions ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_food_cost_reports; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_food_cost_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_food_safety_alerts; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_food_safety_alerts ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_food_safety_incident_updates; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_food_safety_incident_updates ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_food_safety_incidents; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_food_safety_incidents ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_food_safety_logs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_food_safety_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: staff hnm_import_admin_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY hnm_import_admin_insert ON public.staff FOR INSERT TO authenticated WITH CHECK (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'ADMIN'::text)));


--
-- Name: staff hnm_import_admin_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY hnm_import_admin_select ON public.staff FOR SELECT TO authenticated USING (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'ADMIN'::text)));


--
-- Name: staff hnm_import_admin_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY hnm_import_admin_update ON public.staff FOR UPDATE TO authenticated USING (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'ADMIN'::text))) WITH CHECK (((auth.uid() IS NOT NULL) AND (public.get_user_role(auth.uid()) = 'ADMIN'::text)));


--
-- Name: hnm_incidents; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_incidents ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_inventory_transactions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_inventory_transactions ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_management_report_changes; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_management_report_changes ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_management_reports; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_management_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_meal_distributions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_meal_distributions ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_menu_items; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_menu_items ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_menus; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_menus ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_payroll; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_payroll ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_payrolls; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_payrolls ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_pos_device_credentials; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_pos_device_credentials ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_pos_device_sync_status; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_pos_device_sync_status ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_pos_devices; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_pos_devices ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_pos_orders; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_pos_orders ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_products; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_products ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_recruitment_campaigns; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_recruitment_campaigns ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_salary_scales; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_salary_scales ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_sop_assessments; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_sop_assessments ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_sop_provisional_approvals; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_sop_provisional_approvals ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_staff_profiles; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_staff_profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_staffs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_staffs ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_stocktake_audit_logs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_stocktake_audit_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_stocktake_lines; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_stocktake_lines ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_stocktake_lines hnm_stocktake_lines_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY hnm_stocktake_lines_read ON public.hnm_stocktake_lines FOR SELECT TO authenticated USING (((auth.uid() IS NOT NULL) AND (COALESCE(public.get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text]))));


--
-- Name: hnm_stocktake_sessions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_stocktake_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_stocktake_sessions hnm_stocktake_sessions_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY hnm_stocktake_sessions_read ON public.hnm_stocktake_sessions FOR SELECT TO authenticated USING (((auth.uid() IS NOT NULL) AND (COALESCE(public.get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text]))));


--
-- Name: hnm_storage_checks; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_storage_checks ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_storage_incident_assignments; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_storage_incident_assignments ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_storage_incidents; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_storage_incidents ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_supplier_assessments; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_supplier_assessments ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_supplier_ncr; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_supplier_ncr ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_supplier_price_positions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_supplier_price_positions ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_surveys; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_surveys ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_therapeutic_orders; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_therapeutic_orders ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_three_step_inspections; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_three_step_inspections ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_training_catalog; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_training_catalog ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_training_catalog_changes; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_training_catalog_changes ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_violations; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_violations ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_visual_a1_scores; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_visual_a1_scores ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_visual_quiz_attempts; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_visual_quiz_attempts ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_visual_quiz_changes; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_visual_quiz_changes ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_visual_quiz_questions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_visual_quiz_questions ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_waste_archive_log; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_waste_archive_log ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_waste_revisions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.hnm_waste_revisions ENABLE ROW LEVEL SECURITY;

--
-- Name: ingredient_receipt_requests; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.ingredient_receipt_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: ingredients; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;

--
-- Name: ingredients ingredients_read_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY ingredients_read_authenticated ON public.ingredients FOR SELECT TO authenticated USING (true);


--
-- Name: ingredients ingredients_write_admin; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY ingredients_write_admin ON public.ingredients TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: inventory_batches inventory_batches_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY inventory_batches_authenticated ON public.inventory_batches TO authenticated USING (true) WITH CHECK (true);


--
-- Name: production_batches kitchen_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY kitchen_write ON public.production_batches TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text]))) WITH CHECK ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: hnm_management_report_changes management_report_changes_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY management_report_changes_read ON public.hnm_management_report_changes FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: hnm_management_reports management_reports_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY management_reports_read ON public.hnm_management_reports FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: hnm_menu_items menu_items_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY menu_items_read ON public.hnm_menu_items FOR SELECT TO authenticated USING (true);


--
-- Name: hnm_menu_items menu_items_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY menu_items_write ON public.hnm_menu_items TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'CASHIER'::text]))) WITH CHECK ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'CASHIER'::text])));


--
-- Name: production_batches operations_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY operations_authenticated ON public.production_batches TO authenticated USING (true) WITH CHECK (true);


--
-- Name: outbox_events; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.outbox_events ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_pos_orders pos_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY pos_write ON public.hnm_pos_orders TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text]))) WITH CHECK ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CASHIER'::text])));


--
-- Name: production_batches; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.production_batches ENABLE ROW LEVEL SECURITY;

--
-- Name: products products_read_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY products_read_authenticated ON public.products FOR SELECT TO authenticated USING (true);


--
-- Name: products products_write_admin; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY products_write_admin ON public.products TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: purchase_order_details; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.purchase_order_details ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_ccp_logs qa_logs_authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY qa_logs_authenticated_read ON public.hnm_ccp_logs FOR SELECT TO authenticated USING (true);


--
-- Name: role_permissions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

--
-- Name: sabl_delivery_actions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.sabl_delivery_actions ENABLE ROW LEVEL SECURITY;

--
-- Name: sabl_delivery_incidents; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.sabl_delivery_incidents ENABLE ROW LEVEL SECURITY;

--
-- Name: sabl_delivery_records; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.sabl_delivery_records ENABLE ROW LEVEL SECURITY;

--
-- Name: sabl_delivery_records sabl_delivery_records_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY sabl_delivery_records_read ON public.sabl_delivery_records FOR SELECT TO authenticated USING ((COALESCE(public.get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: hnm_food_safety_alerts safety_alerts_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY safety_alerts_read ON public.hnm_food_safety_alerts FOR SELECT TO authenticated USING (((public.get_user_role(auth.uid()) = 'ADMIN'::text) OR (public.get_user_role(auth.uid()) = recipient_role)));


--
-- Name: hnm_food_safety_incidents safety_incidents_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY safety_incidents_read ON public.hnm_food_safety_incidents FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text, 'WAREHOUSE'::text])));


--
-- Name: hnm_food_safety_incident_updates safety_updates_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY safety_updates_read ON public.hnm_food_safety_incident_updates FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text, 'WAREHOUSE'::text])));


--
-- Name: sales_transactions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.sales_transactions ENABLE ROW LEVEL SECURITY;

--
-- Name: sales_transactions sales_transactions_authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY sales_transactions_authenticated_read ON public.sales_transactions FOR SELECT TO authenticated USING (true);


--
-- Name: settings; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

--
-- Name: settings settings_read_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY settings_read_authenticated ON public.settings FOR SELECT TO authenticated USING (true);


--
-- Name: settings settings_write_admin; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY settings_write_admin ON public.settings TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: shifts; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;

--
-- Name: shifts shifts_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY shifts_authenticated ON public.shifts TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_sop_assessments sop_assessments_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY sop_assessments_read ON public.hnm_sop_assessments FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));


--
-- Name: hnm_sop_provisional_approvals sop_provisional_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY sop_provisional_read ON public.hnm_sop_provisional_approvals FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));


--
-- Name: stock_exports; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.stock_exports ENABLE ROW LEVEL SECURITY;

--
-- Name: stock_exports stock_exports_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY stock_exports_authenticated ON public.stock_exports TO authenticated USING (true) WITH CHECK (true);


--
-- Name: hnm_stocktake_audit_logs stocktake_audit_logs_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY stocktake_audit_logs_read ON public.hnm_stocktake_audit_logs FOR SELECT TO authenticated USING ((COALESCE(public.get_user_role(auth.uid()), ''::text) = ANY (ARRAY['ADMIN'::text, 'TQL_DU_AN'::text, 'QLC'::text])));


--
-- Name: hnm_storage_incident_assignments storage_assignments_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY storage_assignments_read ON public.hnm_storage_incident_assignments FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: hnm_storage_checks storage_checks_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY storage_checks_read ON public.hnm_storage_checks FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'QA'::text])));


--
-- Name: hnm_storage_incidents storage_incidents_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY storage_incidents_read ON public.hnm_storage_incidents FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: hnm_supplier_assessments supplier_assessments_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_assessments_read ON public.hnm_supplier_assessments FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));


--
-- Name: confidential_supplier_contracts supplier_contract_position_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_contract_position_read ON public.confidential_supplier_contracts FOR SELECT TO authenticated USING (public.fn_can_manage_supplier_prices());


--
-- Name: confidential_supplier_contracts supplier_contract_read_authorized; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_contract_read_authorized ON public.confidential_supplier_contracts FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])));


--
-- Name: supplier_debts; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.supplier_debts ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_supplier_ncr supplier_ncr_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_ncr_read ON public.hnm_supplier_ncr FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text, 'WAREHOUSE'::text])));


--
-- Name: supplier_payables; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.supplier_payables ENABLE ROW LEVEL SECURITY;

--
-- Name: supplier_payables supplier_payables_read_authorized; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_payables_read_authorized ON public.supplier_payables FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])));


--
-- Name: supplier_payments; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.supplier_payments ENABLE ROW LEVEL SECURITY;

--
-- Name: supplier_price_history; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.supplier_price_history ENABLE ROW LEVEL SECURITY;

--
-- Name: supplier_price_history supplier_price_position_restrict_delete; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_price_position_restrict_delete ON public.supplier_price_history AS RESTRICTIVE FOR DELETE TO authenticated USING (public.fn_can_manage_supplier_prices());


--
-- Name: supplier_prices supplier_price_position_restrict_delete; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_price_position_restrict_delete ON public.supplier_prices AS RESTRICTIVE FOR DELETE TO authenticated USING (public.fn_can_manage_supplier_prices());


--
-- Name: supplier_price_history supplier_price_position_restrict_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_price_position_restrict_insert ON public.supplier_price_history AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (public.fn_can_manage_supplier_prices());


--
-- Name: supplier_prices supplier_price_position_restrict_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_price_position_restrict_insert ON public.supplier_prices AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (public.fn_can_manage_supplier_prices());


--
-- Name: supplier_price_history supplier_price_position_restrict_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_price_position_restrict_update ON public.supplier_price_history AS RESTRICTIVE FOR UPDATE TO authenticated USING (public.fn_can_manage_supplier_prices()) WITH CHECK (public.fn_can_manage_supplier_prices());


--
-- Name: supplier_prices supplier_price_position_restrict_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_price_position_restrict_update ON public.supplier_prices AS RESTRICTIVE FOR UPDATE TO authenticated USING (public.fn_can_manage_supplier_prices()) WITH CHECK (public.fn_can_manage_supplier_prices());


--
-- Name: supplier_price_history supplier_price_position_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_price_position_write ON public.supplier_price_history TO authenticated USING (public.fn_can_manage_supplier_prices()) WITH CHECK (public.fn_can_manage_supplier_prices());


--
-- Name: supplier_prices supplier_price_position_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY supplier_price_position_write ON public.supplier_prices TO authenticated USING (public.fn_can_manage_supplier_prices()) WITH CHECK (public.fn_can_manage_supplier_prices());


--
-- Name: supplier_prices; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.supplier_prices ENABLE ROW LEVEL SECURITY;

--
-- Name: suppliers suppliers_all_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY suppliers_all_authenticated ON public.suppliers TO authenticated USING (true) WITH CHECK (true);


--
-- Name: system_settings; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: system_settings system_settings_read_authenticated; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY system_settings_read_authenticated ON public.system_settings FOR SELECT TO authenticated USING (true);


--
-- Name: system_settings system_settings_write_admin; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY system_settings_write_admin ON public.system_settings TO authenticated USING ((public.get_user_role(auth.uid()) = 'ADMIN'::text)) WITH CHECK ((public.get_user_role(auth.uid()) = 'ADMIN'::text));


--
-- Name: therapeutic_bom_exports; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.therapeutic_bom_exports ENABLE ROW LEVEL SECURITY;

--
-- Name: therapeutic_delivery_requests; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.therapeutic_delivery_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: therapeutic_status_requests; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.therapeutic_status_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_three_step_inspections three_step_authenticated_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY three_step_authenticated_read ON public.hnm_three_step_inspections FOR SELECT TO authenticated USING (true);


--
-- Name: hnm_training_catalog training_catalog_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY training_catalog_read ON public.hnm_training_catalog FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));


--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

--
-- Name: user_roles user_roles_read_self; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY user_roles_read_self ON public.user_roles FOR SELECT TO authenticated USING ((id = auth.uid()));


--
-- Name: users; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_visual_a1_scores visual_scores_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY visual_scores_read ON public.hnm_visual_a1_scores FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'QA'::text])));


--
-- Name: warehouse_catalog; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.warehouse_catalog ENABLE ROW LEVEL SECURITY;

--
-- Name: warehouse_catalog warehouse_catalog_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY warehouse_catalog_read ON public.warehouse_catalog FOR SELECT TO authenticated USING (true);


--
-- Name: branches warehouse_write; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY warehouse_write ON public.branches TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text]))) WITH CHECK ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'WAREHOUSE'::text])));


--
-- Name: hnm_waste_archive_log waste_archive_log_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY waste_archive_log_read ON public.hnm_waste_archive_log FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: waste_records waste_create; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY waste_create ON public.waste_records FOR INSERT TO authenticated WITH CHECK (((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])) AND (created_by = auth.uid()) AND (archived_at IS NULL)));


--
-- Name: waste_records waste_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY waste_read ON public.waste_records FOR SELECT TO authenticated USING (true);


--
-- Name: waste_records; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.waste_records ENABLE ROW LEVEL SECURITY;

--
-- Name: hnm_waste_revisions waste_revision_read; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY waste_revision_read ON public.hnm_waste_revisions FOR SELECT TO authenticated USING ((public.get_user_role(auth.uid()) = ANY (ARRAY['ADMIN'::text, 'CHEF'::text, 'QA'::text])));


--
-- Name: messages; Type: ROW SECURITY; Schema: realtime; Owner: supabase_realtime_admin
--

ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

--
-- Name: objects Allow all storage for test; Type: POLICY; Schema: storage; Owner: supabase_storage_admin
--

CREATE POLICY "Allow all storage for test" ON storage.objects USING (true) WITH CHECK (true);


--
-- Name: objects Allow public access to documents_repository; Type: POLICY; Schema: storage; Owner: supabase_storage_admin
--

CREATE POLICY "Allow public access to documents_repository" ON storage.objects TO authenticated, anon USING ((bucket_id = 'documents_repository'::text)) WITH CHECK ((bucket_id = 'documents_repository'::text));


--
-- Name: objects Allow public upload to documents; Type: POLICY; Schema: storage; Owner: supabase_storage_admin
--

CREATE POLICY "Allow public upload to documents" ON storage.objects FOR INSERT TO authenticated, anon WITH CHECK ((bucket_id = 'documents'::text));


--
-- Name: objects Auth Insert; Type: POLICY; Schema: storage; Owner: supabase_storage_admin
--

CREATE POLICY "Auth Insert" ON storage.objects FOR INSERT TO authenticated, anon WITH CHECK ((bucket_id = ANY (ARRAY['documents'::text, 'files'::text])));


--
-- Name: objects Public Access; Type: POLICY; Schema: storage; Owner: supabase_storage_admin
--

CREATE POLICY "Public Access" ON storage.objects FOR SELECT TO authenticated, anon USING ((bucket_id = 'documents'::text));


--
-- Name: bucket_lifecycle_states; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.bucket_lifecycle_states ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.buckets ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets_analytics; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.buckets_analytics ENABLE ROW LEVEL SECURITY;

--
-- Name: buckets_vectors; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.buckets_vectors ENABLE ROW LEVEL SECURITY;

--
-- Name: lifecycle_abandoned_artifacts; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.lifecycle_abandoned_artifacts ENABLE ROW LEVEL SECURITY;

--
-- Name: migrations; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.migrations ENABLE ROW LEVEL SECURITY;

--
-- Name: objects; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

--
-- Name: s3_multipart_uploads; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.s3_multipart_uploads ENABLE ROW LEVEL SECURITY;

--
-- Name: s3_multipart_uploads_parts; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.s3_multipart_uploads_parts ENABLE ROW LEVEL SECURITY;

--
-- Name: vector_indexes; Type: ROW SECURITY; Schema: storage; Owner: supabase_storage_admin
--

ALTER TABLE storage.vector_indexes ENABLE ROW LEVEL SECURITY;

--
-- Name: supabase_realtime; Type: PUBLICATION; Schema: -; Owner: postgres
--

CREATE PUBLICATION supabase_realtime WITH (publish = 'insert, update, delete, truncate');


ALTER PUBLICATION supabase_realtime OWNER TO postgres;

--
-- Name: supabase_realtime_messages_publication; Type: PUBLICATION; Schema: -; Owner: supabase_admin
--

CREATE PUBLICATION supabase_realtime_messages_publication WITH (publish = 'insert, update, delete, truncate');


ALTER PUBLICATION supabase_realtime_messages_publication OWNER TO supabase_admin;

--
-- Name: supabase_realtime ccp_soft_gate_overrides; Type: PUBLICATION TABLE; Schema: public; Owner: postgres
--

ALTER PUBLICATION supabase_realtime ADD TABLE ONLY public.ccp_soft_gate_overrides;


--
-- Name: supabase_realtime hnm_ccp_logs; Type: PUBLICATION TABLE; Schema: public; Owner: postgres
--

ALTER PUBLICATION supabase_realtime ADD TABLE ONLY public.hnm_ccp_logs;


--
-- Name: supabase_realtime hnm_three_step_inspections; Type: PUBLICATION TABLE; Schema: public; Owner: postgres
--

ALTER PUBLICATION supabase_realtime ADD TABLE ONLY public.hnm_three_step_inspections;


--
-- Name: supabase_realtime_messages_publication messages; Type: PUBLICATION TABLE; Schema: realtime; Owner: supabase_admin
--

ALTER PUBLICATION supabase_realtime_messages_publication ADD TABLE ONLY realtime.messages;


--
-- Name: SCHEMA auth; Type: ACL; Schema: -; Owner: supabase_admin
--

GRANT USAGE ON SCHEMA auth TO anon;
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT USAGE ON SCHEMA auth TO service_role;
GRANT ALL ON SCHEMA auth TO supabase_auth_admin;
GRANT ALL ON SCHEMA auth TO dashboard_user;
GRANT USAGE ON SCHEMA auth TO postgres;


--
-- Name: SCHEMA extensions; Type: ACL; Schema: -; Owner: postgres
--

GRANT USAGE ON SCHEMA extensions TO anon;
GRANT USAGE ON SCHEMA extensions TO authenticated;
GRANT USAGE ON SCHEMA extensions TO service_role;
GRANT ALL ON SCHEMA extensions TO dashboard_user;


--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;


--
-- Name: SCHEMA realtime; Type: ACL; Schema: -; Owner: supabase_admin
--

GRANT USAGE ON SCHEMA realtime TO postgres WITH GRANT OPTION;
GRANT USAGE ON SCHEMA realtime TO anon;
GRANT USAGE ON SCHEMA realtime TO service_role;
GRANT ALL ON SCHEMA realtime TO supabase_realtime_admin;
GRANT USAGE ON SCHEMA realtime TO authenticated;


--
-- Name: SCHEMA storage; Type: ACL; Schema: -; Owner: supabase_admin
--

GRANT USAGE ON SCHEMA storage TO postgres WITH GRANT OPTION;
GRANT USAGE ON SCHEMA storage TO anon;
GRANT USAGE ON SCHEMA storage TO authenticated;
GRANT USAGE ON SCHEMA storage TO service_role;
GRANT ALL ON SCHEMA storage TO supabase_storage_admin WITH GRANT OPTION;
GRANT ALL ON SCHEMA storage TO dashboard_user;


--
-- Name: SCHEMA vault; Type: ACL; Schema: -; Owner: supabase_admin
--

GRANT USAGE ON SCHEMA vault TO postgres WITH GRANT OPTION;
GRANT USAGE ON SCHEMA vault TO service_role;


--
-- Name: FUNCTION email(); Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON FUNCTION auth.email() TO dashboard_user;


--
-- Name: FUNCTION jwt(); Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON FUNCTION auth.jwt() TO postgres;
GRANT ALL ON FUNCTION auth.jwt() TO dashboard_user;


--
-- Name: FUNCTION role(); Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON FUNCTION auth.role() TO dashboard_user;


--
-- Name: FUNCTION uid(); Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON FUNCTION auth.uid() TO dashboard_user;


--
-- Name: FUNCTION armor(bytea); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.armor(bytea) FROM postgres;
GRANT ALL ON FUNCTION extensions.armor(bytea) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.armor(bytea) TO dashboard_user;


--
-- Name: FUNCTION armor(bytea, text[], text[]); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.armor(bytea, text[], text[]) FROM postgres;
GRANT ALL ON FUNCTION extensions.armor(bytea, text[], text[]) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.armor(bytea, text[], text[]) TO dashboard_user;


--
-- Name: FUNCTION crypt(text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.crypt(text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.crypt(text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.crypt(text, text) TO dashboard_user;


--
-- Name: FUNCTION dearmor(text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.dearmor(text) FROM postgres;
GRANT ALL ON FUNCTION extensions.dearmor(text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.dearmor(text) TO dashboard_user;


--
-- Name: FUNCTION decrypt(bytea, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.decrypt(bytea, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.decrypt(bytea, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.decrypt(bytea, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION decrypt_iv(bytea, bytea, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.decrypt_iv(bytea, bytea, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.decrypt_iv(bytea, bytea, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.decrypt_iv(bytea, bytea, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION digest(bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.digest(bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.digest(bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.digest(bytea, text) TO dashboard_user;


--
-- Name: FUNCTION digest(text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.digest(text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.digest(text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.digest(text, text) TO dashboard_user;


--
-- Name: FUNCTION encrypt(bytea, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.encrypt(bytea, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.encrypt(bytea, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.encrypt(bytea, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION encrypt_iv(bytea, bytea, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.encrypt_iv(bytea, bytea, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.encrypt_iv(bytea, bytea, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.encrypt_iv(bytea, bytea, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION gen_random_bytes(integer); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.gen_random_bytes(integer) FROM postgres;
GRANT ALL ON FUNCTION extensions.gen_random_bytes(integer) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.gen_random_bytes(integer) TO dashboard_user;


--
-- Name: FUNCTION gen_random_uuid(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.gen_random_uuid() FROM postgres;
GRANT ALL ON FUNCTION extensions.gen_random_uuid() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.gen_random_uuid() TO dashboard_user;


--
-- Name: FUNCTION gen_salt(text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.gen_salt(text) FROM postgres;
GRANT ALL ON FUNCTION extensions.gen_salt(text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.gen_salt(text) TO dashboard_user;


--
-- Name: FUNCTION gen_salt(text, integer); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.gen_salt(text, integer) FROM postgres;
GRANT ALL ON FUNCTION extensions.gen_salt(text, integer) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.gen_salt(text, integer) TO dashboard_user;


--
-- Name: FUNCTION grant_pg_cron_access(); Type: ACL; Schema: extensions; Owner: supabase_admin
--

REVOKE ALL ON FUNCTION extensions.grant_pg_cron_access() FROM supabase_admin;
GRANT ALL ON FUNCTION extensions.grant_pg_cron_access() TO supabase_admin WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.grant_pg_cron_access() TO dashboard_user;


--
-- Name: FUNCTION grant_pg_graphql_access(); Type: ACL; Schema: extensions; Owner: supabase_admin
--

GRANT ALL ON FUNCTION extensions.grant_pg_graphql_access() TO postgres WITH GRANT OPTION;


--
-- Name: FUNCTION grant_pg_net_access(); Type: ACL; Schema: extensions; Owner: supabase_admin
--

REVOKE ALL ON FUNCTION extensions.grant_pg_net_access() FROM supabase_admin;
GRANT ALL ON FUNCTION extensions.grant_pg_net_access() TO supabase_admin WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.grant_pg_net_access() TO dashboard_user;


--
-- Name: FUNCTION hmac(bytea, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.hmac(bytea, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.hmac(bytea, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.hmac(bytea, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION hmac(text, text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.hmac(text, text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.hmac(text, text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.hmac(text, text, text) TO dashboard_user;


--
-- Name: FUNCTION pg_stat_statements(showtext boolean, OUT userid oid, OUT dbid oid, OUT toplevel boolean, OUT queryid bigint, OUT query text, OUT plans bigint, OUT total_plan_time double precision, OUT min_plan_time double precision, OUT max_plan_time double precision, OUT mean_plan_time double precision, OUT stddev_plan_time double precision, OUT calls bigint, OUT total_exec_time double precision, OUT min_exec_time double precision, OUT max_exec_time double precision, OUT mean_exec_time double precision, OUT stddev_exec_time double precision, OUT rows bigint, OUT shared_blks_hit bigint, OUT shared_blks_read bigint, OUT shared_blks_dirtied bigint, OUT shared_blks_written bigint, OUT local_blks_hit bigint, OUT local_blks_read bigint, OUT local_blks_dirtied bigint, OUT local_blks_written bigint, OUT temp_blks_read bigint, OUT temp_blks_written bigint, OUT shared_blk_read_time double precision, OUT shared_blk_write_time double precision, OUT local_blk_read_time double precision, OUT local_blk_write_time double precision, OUT temp_blk_read_time double precision, OUT temp_blk_write_time double precision, OUT wal_records bigint, OUT wal_fpi bigint, OUT wal_bytes numeric, OUT jit_functions bigint, OUT jit_generation_time double precision, OUT jit_inlining_count bigint, OUT jit_inlining_time double precision, OUT jit_optimization_count bigint, OUT jit_optimization_time double precision, OUT jit_emission_count bigint, OUT jit_emission_time double precision, OUT jit_deform_count bigint, OUT jit_deform_time double precision, OUT stats_since timestamp with time zone, OUT minmax_stats_since timestamp with time zone); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pg_stat_statements(showtext boolean, OUT userid oid, OUT dbid oid, OUT toplevel boolean, OUT queryid bigint, OUT query text, OUT plans bigint, OUT total_plan_time double precision, OUT min_plan_time double precision, OUT max_plan_time double precision, OUT mean_plan_time double precision, OUT stddev_plan_time double precision, OUT calls bigint, OUT total_exec_time double precision, OUT min_exec_time double precision, OUT max_exec_time double precision, OUT mean_exec_time double precision, OUT stddev_exec_time double precision, OUT rows bigint, OUT shared_blks_hit bigint, OUT shared_blks_read bigint, OUT shared_blks_dirtied bigint, OUT shared_blks_written bigint, OUT local_blks_hit bigint, OUT local_blks_read bigint, OUT local_blks_dirtied bigint, OUT local_blks_written bigint, OUT temp_blks_read bigint, OUT temp_blks_written bigint, OUT shared_blk_read_time double precision, OUT shared_blk_write_time double precision, OUT local_blk_read_time double precision, OUT local_blk_write_time double precision, OUT temp_blk_read_time double precision, OUT temp_blk_write_time double precision, OUT wal_records bigint, OUT wal_fpi bigint, OUT wal_bytes numeric, OUT jit_functions bigint, OUT jit_generation_time double precision, OUT jit_inlining_count bigint, OUT jit_inlining_time double precision, OUT jit_optimization_count bigint, OUT jit_optimization_time double precision, OUT jit_emission_count bigint, OUT jit_emission_time double precision, OUT jit_deform_count bigint, OUT jit_deform_time double precision, OUT stats_since timestamp with time zone, OUT minmax_stats_since timestamp with time zone) FROM postgres;
GRANT ALL ON FUNCTION extensions.pg_stat_statements(showtext boolean, OUT userid oid, OUT dbid oid, OUT toplevel boolean, OUT queryid bigint, OUT query text, OUT plans bigint, OUT total_plan_time double precision, OUT min_plan_time double precision, OUT max_plan_time double precision, OUT mean_plan_time double precision, OUT stddev_plan_time double precision, OUT calls bigint, OUT total_exec_time double precision, OUT min_exec_time double precision, OUT max_exec_time double precision, OUT mean_exec_time double precision, OUT stddev_exec_time double precision, OUT rows bigint, OUT shared_blks_hit bigint, OUT shared_blks_read bigint, OUT shared_blks_dirtied bigint, OUT shared_blks_written bigint, OUT local_blks_hit bigint, OUT local_blks_read bigint, OUT local_blks_dirtied bigint, OUT local_blks_written bigint, OUT temp_blks_read bigint, OUT temp_blks_written bigint, OUT shared_blk_read_time double precision, OUT shared_blk_write_time double precision, OUT local_blk_read_time double precision, OUT local_blk_write_time double precision, OUT temp_blk_read_time double precision, OUT temp_blk_write_time double precision, OUT wal_records bigint, OUT wal_fpi bigint, OUT wal_bytes numeric, OUT jit_functions bigint, OUT jit_generation_time double precision, OUT jit_inlining_count bigint, OUT jit_inlining_time double precision, OUT jit_optimization_count bigint, OUT jit_optimization_time double precision, OUT jit_emission_count bigint, OUT jit_emission_time double precision, OUT jit_deform_count bigint, OUT jit_deform_time double precision, OUT stats_since timestamp with time zone, OUT minmax_stats_since timestamp with time zone) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pg_stat_statements(showtext boolean, OUT userid oid, OUT dbid oid, OUT toplevel boolean, OUT queryid bigint, OUT query text, OUT plans bigint, OUT total_plan_time double precision, OUT min_plan_time double precision, OUT max_plan_time double precision, OUT mean_plan_time double precision, OUT stddev_plan_time double precision, OUT calls bigint, OUT total_exec_time double precision, OUT min_exec_time double precision, OUT max_exec_time double precision, OUT mean_exec_time double precision, OUT stddev_exec_time double precision, OUT rows bigint, OUT shared_blks_hit bigint, OUT shared_blks_read bigint, OUT shared_blks_dirtied bigint, OUT shared_blks_written bigint, OUT local_blks_hit bigint, OUT local_blks_read bigint, OUT local_blks_dirtied bigint, OUT local_blks_written bigint, OUT temp_blks_read bigint, OUT temp_blks_written bigint, OUT shared_blk_read_time double precision, OUT shared_blk_write_time double precision, OUT local_blk_read_time double precision, OUT local_blk_write_time double precision, OUT temp_blk_read_time double precision, OUT temp_blk_write_time double precision, OUT wal_records bigint, OUT wal_fpi bigint, OUT wal_bytes numeric, OUT jit_functions bigint, OUT jit_generation_time double precision, OUT jit_inlining_count bigint, OUT jit_inlining_time double precision, OUT jit_optimization_count bigint, OUT jit_optimization_time double precision, OUT jit_emission_count bigint, OUT jit_emission_time double precision, OUT jit_deform_count bigint, OUT jit_deform_time double precision, OUT stats_since timestamp with time zone, OUT minmax_stats_since timestamp with time zone) TO dashboard_user;


--
-- Name: FUNCTION pg_stat_statements_info(OUT dealloc bigint, OUT stats_reset timestamp with time zone); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pg_stat_statements_info(OUT dealloc bigint, OUT stats_reset timestamp with time zone) FROM postgres;
GRANT ALL ON FUNCTION extensions.pg_stat_statements_info(OUT dealloc bigint, OUT stats_reset timestamp with time zone) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pg_stat_statements_info(OUT dealloc bigint, OUT stats_reset timestamp with time zone) TO dashboard_user;


--
-- Name: FUNCTION pg_stat_statements_reset(userid oid, dbid oid, queryid bigint, minmax_only boolean); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pg_stat_statements_reset(userid oid, dbid oid, queryid bigint, minmax_only boolean) FROM postgres;
GRANT ALL ON FUNCTION extensions.pg_stat_statements_reset(userid oid, dbid oid, queryid bigint, minmax_only boolean) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pg_stat_statements_reset(userid oid, dbid oid, queryid bigint, minmax_only boolean) TO dashboard_user;


--
-- Name: FUNCTION pgp_armor_headers(text, OUT key text, OUT value text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_armor_headers(text, OUT key text, OUT value text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_armor_headers(text, OUT key text, OUT value text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_armor_headers(text, OUT key text, OUT value text) TO dashboard_user;


--
-- Name: FUNCTION pgp_key_id(bytea); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_key_id(bytea) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_key_id(bytea) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_key_id(bytea) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_decrypt(bytea, bytea); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_decrypt(bytea, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_decrypt(bytea, bytea, text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea, text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea, text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt(bytea, bytea, text, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_decrypt_bytea(bytea, bytea); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_decrypt_bytea(bytea, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_decrypt_bytea(bytea, bytea, text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea, text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea, text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_decrypt_bytea(bytea, bytea, text, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_encrypt(text, bytea); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_encrypt(text, bytea) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_encrypt(text, bytea) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_encrypt(text, bytea) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_encrypt(text, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_encrypt(text, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_encrypt(text, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_encrypt(text, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_encrypt_bytea(bytea, bytea); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_encrypt_bytea(bytea, bytea) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_encrypt_bytea(bytea, bytea) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_encrypt_bytea(bytea, bytea) TO dashboard_user;


--
-- Name: FUNCTION pgp_pub_encrypt_bytea(bytea, bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_pub_encrypt_bytea(bytea, bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_pub_encrypt_bytea(bytea, bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_pub_encrypt_bytea(bytea, bytea, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_sym_decrypt(bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_sym_decrypt(bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_sym_decrypt(bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_sym_decrypt(bytea, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_sym_decrypt(bytea, text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_sym_decrypt(bytea, text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_sym_decrypt(bytea, text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_sym_decrypt(bytea, text, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_sym_decrypt_bytea(bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_sym_decrypt_bytea(bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_sym_decrypt_bytea(bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_sym_decrypt_bytea(bytea, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_sym_decrypt_bytea(bytea, text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_sym_decrypt_bytea(bytea, text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_sym_decrypt_bytea(bytea, text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_sym_decrypt_bytea(bytea, text, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_sym_encrypt(text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_sym_encrypt(text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_sym_encrypt(text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_sym_encrypt(text, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_sym_encrypt(text, text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_sym_encrypt(text, text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_sym_encrypt(text, text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_sym_encrypt(text, text, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_sym_encrypt_bytea(bytea, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_sym_encrypt_bytea(bytea, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_sym_encrypt_bytea(bytea, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_sym_encrypt_bytea(bytea, text) TO dashboard_user;


--
-- Name: FUNCTION pgp_sym_encrypt_bytea(bytea, text, text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.pgp_sym_encrypt_bytea(bytea, text, text) FROM postgres;
GRANT ALL ON FUNCTION extensions.pgp_sym_encrypt_bytea(bytea, text, text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.pgp_sym_encrypt_bytea(bytea, text, text) TO dashboard_user;


--
-- Name: FUNCTION pgrst_ddl_watch(); Type: ACL; Schema: extensions; Owner: supabase_admin
--

GRANT ALL ON FUNCTION extensions.pgrst_ddl_watch() TO postgres WITH GRANT OPTION;


--
-- Name: FUNCTION pgrst_drop_watch(); Type: ACL; Schema: extensions; Owner: supabase_admin
--

GRANT ALL ON FUNCTION extensions.pgrst_drop_watch() TO postgres WITH GRANT OPTION;


--
-- Name: FUNCTION set_graphql_placeholder(); Type: ACL; Schema: extensions; Owner: supabase_admin
--

GRANT ALL ON FUNCTION extensions.set_graphql_placeholder() TO postgres WITH GRANT OPTION;


--
-- Name: FUNCTION uuid_generate_v1(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_generate_v1() FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_generate_v1() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_generate_v1() TO dashboard_user;


--
-- Name: FUNCTION uuid_generate_v1mc(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_generate_v1mc() FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_generate_v1mc() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_generate_v1mc() TO dashboard_user;


--
-- Name: FUNCTION uuid_generate_v3(namespace uuid, name text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_generate_v3(namespace uuid, name text) FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_generate_v3(namespace uuid, name text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_generate_v3(namespace uuid, name text) TO dashboard_user;


--
-- Name: FUNCTION uuid_generate_v4(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_generate_v4() FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_generate_v4() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_generate_v4() TO dashboard_user;


--
-- Name: FUNCTION uuid_generate_v5(namespace uuid, name text); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_generate_v5(namespace uuid, name text) FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_generate_v5(namespace uuid, name text) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_generate_v5(namespace uuid, name text) TO dashboard_user;


--
-- Name: FUNCTION uuid_nil(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_nil() FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_nil() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_nil() TO dashboard_user;


--
-- Name: FUNCTION uuid_ns_dns(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_ns_dns() FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_ns_dns() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_ns_dns() TO dashboard_user;


--
-- Name: FUNCTION uuid_ns_oid(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_ns_oid() FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_ns_oid() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_ns_oid() TO dashboard_user;


--
-- Name: FUNCTION uuid_ns_url(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_ns_url() FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_ns_url() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_ns_url() TO dashboard_user;


--
-- Name: FUNCTION uuid_ns_x500(); Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON FUNCTION extensions.uuid_ns_x500() FROM postgres;
GRANT ALL ON FUNCTION extensions.uuid_ns_x500() TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION extensions.uuid_ns_x500() TO dashboard_user;


--
-- Name: FUNCTION graphql("operationName" text, query text, variables jsonb, extensions jsonb); Type: ACL; Schema: graphql_public; Owner: supabase_admin
--

GRANT ALL ON FUNCTION graphql_public.graphql("operationName" text, query text, variables jsonb, extensions jsonb) TO postgres;
GRANT ALL ON FUNCTION graphql_public.graphql("operationName" text, query text, variables jsonb, extensions jsonb) TO anon;
GRANT ALL ON FUNCTION graphql_public.graphql("operationName" text, query text, variables jsonb, extensions jsonb) TO authenticated;
GRANT ALL ON FUNCTION graphql_public.graphql("operationName" text, query text, variables jsonb, extensions jsonb) TO service_role;


--
-- Name: FUNCTION pg_reload_conf(); Type: ACL; Schema: pg_catalog; Owner: supabase_admin
--

GRANT ALL ON FUNCTION pg_catalog.pg_reload_conf() TO postgres WITH GRANT OPTION;


--
-- Name: FUNCTION get_auth(p_usename text); Type: ACL; Schema: pgbouncer; Owner: supabase_admin
--

REVOKE ALL ON FUNCTION pgbouncer.get_auth(p_usename text) FROM PUBLIC;
GRANT ALL ON FUNCTION pgbouncer.get_auth(p_usename text) TO pgbouncer;


--
-- Name: FUNCTION assign_therapeutic_order_batch(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.assign_therapeutic_order_batch() TO anon;
GRANT ALL ON FUNCTION public.assign_therapeutic_order_batch() TO authenticated;
GRANT ALL ON FUNCTION public.assign_therapeutic_order_batch() TO service_role;


--
-- Name: FUNCTION create_supplier_payable_for_received_po(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.create_supplier_payable_for_received_po() FROM PUBLIC;
GRANT ALL ON FUNCTION public.create_supplier_payable_for_received_po() TO anon;
GRANT ALL ON FUNCTION public.create_supplier_payable_for_received_po() TO authenticated;
GRANT ALL ON FUNCTION public.create_supplier_payable_for_received_po() TO service_role;


--
-- Name: FUNCTION enforce_batch_delivery_qa(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.enforce_batch_delivery_qa() TO anon;
GRANT ALL ON FUNCTION public.enforce_batch_delivery_qa() TO authenticated;
GRANT ALL ON FUNCTION public.enforce_batch_delivery_qa() TO service_role;


--
-- Name: FUNCTION ensure_waste_product(selected_name text, selected_unit text, selected_price numeric); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.ensure_waste_product(selected_name text, selected_unit text, selected_price numeric) FROM PUBLIC;
GRANT ALL ON FUNCTION public.ensure_waste_product(selected_name text, selected_unit text, selected_price numeric) TO anon;
GRANT ALL ON FUNCTION public.ensure_waste_product(selected_name text, selected_unit text, selected_price numeric) TO authenticated;
GRANT ALL ON FUNCTION public.ensure_waste_product(selected_name text, selected_unit text, selected_price numeric) TO service_role;


--
-- Name: TABLE hnm_food_safety_incident_updates; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_food_safety_incident_updates TO service_role;
GRANT ALL ON TABLE public.hnm_food_safety_incident_updates TO authenticated;
GRANT ALL ON TABLE public.hnm_food_safety_incident_updates TO anon;


--
-- Name: FUNCTION fn_add_food_safety_update(p_key uuid, p_incident uuid, p_note text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_add_food_safety_update(p_key uuid, p_incident uuid, p_note text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_add_food_safety_update(p_key uuid, p_incident uuid, p_note text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_add_food_safety_update(p_key uuid, p_incident uuid, p_note text) TO service_role;


--
-- Name: TABLE hnm_training_catalog; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_training_catalog TO service_role;
GRANT ALL ON TABLE public.hnm_training_catalog TO authenticated;
GRANT ALL ON TABLE public.hnm_training_catalog TO anon;


--
-- Name: FUNCTION fn_add_training_catalog(p_key uuid, p_kind text, p_code text, p_title text, p_description text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_add_training_catalog(p_key uuid, p_kind text, p_code text, p_title text, p_description text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_add_training_catalog(p_key uuid, p_kind text, p_code text, p_title text, p_description text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_add_training_catalog(p_key uuid, p_kind text, p_code text, p_title text, p_description text) TO service_role;


--
-- Name: TABLE hnm_csat_actions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_csat_actions TO service_role;
GRANT ALL ON TABLE public.hnm_csat_actions TO authenticated;
GRANT ALL ON TABLE public.hnm_csat_actions TO anon;


--
-- Name: FUNCTION fn_advance_csat_action(p_survey uuid, p_expected integer); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_advance_csat_action(p_survey uuid, p_expected integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_advance_csat_action(p_survey uuid, p_expected integer) TO authenticated;
GRANT ALL ON FUNCTION public.fn_advance_csat_action(p_survey uuid, p_expected integer) TO service_role;


--
-- Name: FUNCTION fn_approve_dish_bom(p_bom_id uuid, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_approve_dish_bom(p_bom_id uuid, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_approve_dish_bom(p_bom_id uuid, p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_approve_dish_bom(p_bom_id uuid, p_idempotency_key uuid) TO service_role;


--
-- Name: TABLE hnm_sop_provisional_approvals; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_sop_provisional_approvals TO service_role;
GRANT ALL ON TABLE public.hnm_sop_provisional_approvals TO authenticated;
GRANT ALL ON TABLE public.hnm_sop_provisional_approvals TO anon;


--
-- Name: FUNCTION fn_approve_sop_provisional(p_assessment uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_approve_sop_provisional(p_assessment uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_approve_sop_provisional(p_assessment uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_approve_sop_provisional(p_assessment uuid) TO service_role;


--
-- Name: FUNCTION fn_approve_stocktake(p_session_id uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_approve_stocktake(p_session_id uuid) TO anon;
GRANT ALL ON FUNCTION public.fn_approve_stocktake(p_session_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_approve_stocktake(p_session_id uuid) TO service_role;


--
-- Name: FUNCTION fn_approve_stocktake_session(p_session_id uuid, p_idempotency_key uuid, p_reason text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_approve_stocktake_session(p_session_id uuid, p_idempotency_key uuid, p_reason text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_approve_stocktake_session(p_session_id uuid, p_idempotency_key uuid, p_reason text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_approve_stocktake_session(p_session_id uuid, p_idempotency_key uuid, p_reason text) TO service_role;


--
-- Name: TABLE hnm_food_safety_incidents; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_food_safety_incidents TO service_role;
GRANT ALL ON TABLE public.hnm_food_safety_incidents TO authenticated;
GRANT ALL ON TABLE public.hnm_food_safety_incidents TO anon;


--
-- Name: FUNCTION fn_archive_food_safety_incident(p_id uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_archive_food_safety_incident(p_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_archive_food_safety_incident(p_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_archive_food_safety_incident(p_id uuid) TO service_role;


--
-- Name: TABLE hnm_sop_assessments; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_sop_assessments TO service_role;
GRANT ALL ON TABLE public.hnm_sop_assessments TO authenticated;
GRANT ALL ON TABLE public.hnm_sop_assessments TO anon;


--
-- Name: FUNCTION fn_archive_sop_assessment(p_id uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_archive_sop_assessment(p_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_archive_sop_assessment(p_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_archive_sop_assessment(p_id uuid) TO service_role;


--
-- Name: TABLE waste_records; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.waste_records TO anon;
GRANT SELECT,INSERT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.waste_records TO authenticated;
GRANT ALL ON TABLE public.waste_records TO service_role;


--
-- Name: FUNCTION fn_archive_waste(p_id uuid, p_reason text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_archive_waste(p_id uuid, p_reason text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_archive_waste(p_id uuid, p_reason text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_archive_waste(p_id uuid, p_reason text) TO service_role;


--
-- Name: TABLE hnm_storage_incident_assignments; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_storage_incident_assignments TO service_role;
GRANT ALL ON TABLE public.hnm_storage_incident_assignments TO authenticated;
GRANT ALL ON TABLE public.hnm_storage_incident_assignments TO anon;


--
-- Name: FUNCTION fn_assign_storage_incident(p_key uuid, p_incident uuid, p_staff_code text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_assign_storage_incident(p_key uuid, p_incident uuid, p_staff_code text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_assign_storage_incident(p_key uuid, p_incident uuid, p_staff_code text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_assign_storage_incident(p_key uuid, p_incident uuid, p_staff_code text) TO service_role;


--
-- Name: FUNCTION fn_calculate_monthly_payroll(p_month_year text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_calculate_monthly_payroll(p_month_year text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_calculate_monthly_payroll(p_month_year text) TO anon;
GRANT ALL ON FUNCTION public.fn_calculate_monthly_payroll(p_month_year text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_calculate_monthly_payroll(p_month_year text) TO service_role;


--
-- Name: FUNCTION fn_can_manage_supplier_prices(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_can_manage_supplier_prices() FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_can_manage_supplier_prices() TO authenticated;
GRANT ALL ON FUNCTION public.fn_can_manage_supplier_prices() TO service_role;


--
-- Name: FUNCTION fn_canteen_pos_summary(p_date date, p_floor smallint); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_canteen_pos_summary(p_date date, p_floor smallint) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_canteen_pos_summary(p_date date, p_floor smallint) TO authenticated;
GRANT ALL ON FUNCTION public.fn_canteen_pos_summary(p_date date, p_floor smallint) TO service_role;


--
-- Name: TABLE hnm_management_reports; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_management_reports TO service_role;
GRANT ALL ON TABLE public.hnm_management_reports TO authenticated;
GRANT ALL ON TABLE public.hnm_management_reports TO anon;


--
-- Name: FUNCTION fn_change_management_report(p_key uuid, p_id uuid, p_action text, p_payload jsonb, p_reason text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_change_management_report(p_key uuid, p_id uuid, p_action text, p_payload jsonb, p_reason text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_change_management_report(p_key uuid, p_id uuid, p_action text, p_payload jsonb, p_reason text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_change_management_report(p_key uuid, p_id uuid, p_action text, p_payload jsonb, p_reason text) TO service_role;


--
-- Name: FUNCTION fn_close_daily_pl(p_date date); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_close_daily_pl(p_date date) TO anon;
GRANT ALL ON FUNCTION public.fn_close_daily_pl(p_date date) TO authenticated;
GRANT ALL ON FUNCTION public.fn_close_daily_pl(p_date date) TO service_role;


--
-- Name: FUNCTION fn_close_food_safety_incident(p_incident uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_close_food_safety_incident(p_incident uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_close_food_safety_incident(p_incident uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_close_food_safety_incident(p_incident uuid) TO service_role;


--
-- Name: TABLE hnm_canteen_milestones; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_canteen_milestones TO service_role;
GRANT ALL ON TABLE public.hnm_canteen_milestones TO authenticated;
GRANT ALL ON TABLE public.hnm_canteen_milestones TO anon;


--
-- Name: FUNCTION fn_complete_canteen_milestone(p_key uuid, p_date date, p_milestone integer); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_complete_canteen_milestone(p_key uuid, p_date date, p_milestone integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_complete_canteen_milestone(p_key uuid, p_date date, p_milestone integer) TO authenticated;
GRANT ALL ON FUNCTION public.fn_complete_canteen_milestone(p_key uuid, p_date date, p_milestone integer) TO service_role;


--
-- Name: FUNCTION fn_correct_csat_survey(p_key uuid, p_id uuid, p_revision integer, p_channel text, p_scores integer[], p_archive boolean, p_reason text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_correct_csat_survey(p_key uuid, p_id uuid, p_revision integer, p_channel text, p_scores integer[], p_archive boolean, p_reason text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_correct_csat_survey(p_key uuid, p_id uuid, p_revision integer, p_channel text, p_scores integer[], p_archive boolean, p_reason text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_correct_csat_survey(p_key uuid, p_id uuid, p_revision integer, p_channel text, p_scores integer[], p_archive boolean, p_reason text) TO service_role;


--
-- Name: FUNCTION fn_create_dish(p_name text, p_category text, p_price numeric); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_create_dish(p_name text, p_category text, p_price numeric) TO anon;
GRANT ALL ON FUNCTION public.fn_create_dish(p_name text, p_category text, p_price numeric) TO authenticated;
GRANT ALL ON FUNCTION public.fn_create_dish(p_name text, p_category text, p_price numeric) TO service_role;


--
-- Name: FUNCTION fn_create_dish_bom(p_dish_id uuid, p_items jsonb, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_create_dish_bom(p_dish_id uuid, p_items jsonb, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_create_dish_bom(p_dish_id uuid, p_items jsonb, p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_create_dish_bom(p_dish_id uuid, p_items jsonb, p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_create_mart_transaction(p_items jsonb, p_method text, p_amount_collected numeric, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_create_mart_transaction(p_items jsonb, p_method text, p_amount_collected numeric, p_idempotency_key uuid) TO anon;
GRANT ALL ON FUNCTION public.fn_create_mart_transaction(p_items jsonb, p_method text, p_amount_collected numeric, p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_create_mart_transaction(p_items jsonb, p_method text, p_amount_collected numeric, p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_create_master02_po(p_key uuid, p_request jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_create_master02_po(p_key uuid, p_request jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_create_master02_po(p_key uuid, p_request jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.fn_create_master02_po(p_key uuid, p_request jsonb) TO service_role;


--
-- Name: FUNCTION fn_create_pos_transaction(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_create_pos_transaction(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_create_pos_transaction(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_create_pos_transaction_device(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid, p_device_id uuid, p_device_secret text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_create_pos_transaction_device(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid, p_device_id uuid, p_device_secret text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_create_pos_transaction_device(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid, p_device_id uuid, p_device_secret text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_create_pos_transaction_device(p_catalog_source text, p_items jsonb, p_method text, p_amount_collected numeric, p_customer_type text, p_floor smallint, p_location text, p_origin_user_id uuid, p_idempotency_key uuid, p_device_id uuid, p_device_secret text) TO service_role;


--
-- Name: FUNCTION fn_create_stocktake_draft(p_code text, p_date date, p_warehouse text, p_notes text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_create_stocktake_draft(p_code text, p_date date, p_warehouse text, p_notes text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_create_stocktake_draft(p_code text, p_date date, p_warehouse text, p_notes text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_create_stocktake_draft(p_code text, p_date date, p_warehouse text, p_notes text) TO service_role;


--
-- Name: FUNCTION fn_create_supplier_contract(p_supplier_id text, p_ingredient_id text, p_contract_unit_price numeric, p_effective_from date, p_effective_to date, p_idempotency_key text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_create_supplier_contract(p_supplier_id text, p_ingredient_id text, p_contract_unit_price numeric, p_effective_from date, p_effective_to date, p_idempotency_key text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_create_supplier_contract(p_supplier_id text, p_ingredient_id text, p_contract_unit_price numeric, p_effective_from date, p_effective_to date, p_idempotency_key text) TO anon;
GRANT ALL ON FUNCTION public.fn_create_supplier_contract(p_supplier_id text, p_ingredient_id text, p_contract_unit_price numeric, p_effective_from date, p_effective_to date, p_idempotency_key text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_create_supplier_contract(p_supplier_id text, p_ingredient_id text, p_contract_unit_price numeric, p_effective_from date, p_effective_to date, p_idempotency_key text) TO service_role;


--
-- Name: TABLE production_batches; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.production_batches TO anon;
GRANT ALL ON TABLE public.production_batches TO authenticated;
GRANT ALL ON TABLE public.production_batches TO service_role;


--
-- Name: FUNCTION fn_deliver_production_batch(p_batch_id uuid, p_delivered_qty numeric, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_deliver_production_batch(p_batch_id uuid, p_delivered_qty numeric, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_deliver_production_batch(p_batch_id uuid, p_delivered_qty numeric, p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_deliver_production_batch(p_batch_id uuid, p_delivered_qty numeric, p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_deliver_therapeutic_orders(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_deliver_therapeutic_orders(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_deliver_therapeutic_orders(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_deliver_therapeutic_orders(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_deliver_therapeutic_orders_without_export(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_deliver_therapeutic_orders_without_export(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_deliver_therapeutic_orders_without_export(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) TO service_role;


--
-- Name: TABLE hnm_three_step_inspections; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_three_step_inspections TO anon;
GRANT ALL ON TABLE public.hnm_three_step_inspections TO authenticated;
GRANT ALL ON TABLE public.hnm_three_step_inspections TO service_role;


--
-- Name: FUNCTION fn_dispose_three_step_sample(p_inspection_id uuid, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_dispose_three_step_sample(p_inspection_id uuid, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_dispose_three_step_sample(p_inspection_id uuid, p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_dispose_three_step_sample_v2(p_id uuid, p_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_dispose_three_step_sample_v2(p_id uuid, p_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_dispose_three_step_sample_v2(p_id uuid, p_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_dispose_three_step_sample_v2(p_id uuid, p_key uuid) TO service_role;


--
-- Name: TABLE hnm_pos_devices; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_pos_devices TO service_role;
GRANT ALL ON TABLE public.hnm_pos_devices TO anon;
GRANT ALL ON TABLE public.hnm_pos_devices TO authenticated;


--
-- Name: FUNCTION fn_enroll_pos_device(p_id uuid, p_name text, p_floor smallint, p_secret text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_enroll_pos_device(p_id uuid, p_name text, p_floor smallint, p_secret text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_enroll_pos_device(p_id uuid, p_name text, p_floor smallint, p_secret text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_enroll_pos_device(p_id uuid, p_name text, p_floor smallint, p_secret text) TO service_role;


--
-- Name: FUNCTION fn_financial_summary(p_report_date date); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_financial_summary(p_report_date date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_financial_summary(p_report_date date) TO anon;
GRANT ALL ON FUNCTION public.fn_financial_summary(p_report_date date) TO authenticated;
GRANT ALL ON FUNCTION public.fn_financial_summary(p_report_date date) TO service_role;


--
-- Name: FUNCTION fn_food_cost_source_summary(p_date date); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_food_cost_source_summary(p_date date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_food_cost_source_summary(p_date date) TO authenticated;
GRANT ALL ON FUNCTION public.fn_food_cost_source_summary(p_date date) TO service_role;


--
-- Name: FUNCTION fn_get_dish_bom_snapshot(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_get_dish_bom_snapshot() FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_get_dish_bom_snapshot() TO authenticated;
GRANT ALL ON FUNCTION public.fn_get_dish_bom_snapshot() TO service_role;


--
-- Name: FUNCTION fn_guard_supplier_price_write(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_guard_supplier_price_write() FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_guard_supplier_price_write() TO service_role;


--
-- Name: FUNCTION fn_list_food_cost_reports(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_list_food_cost_reports() FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_list_food_cost_reports() TO authenticated;
GRANT ALL ON FUNCTION public.fn_list_food_cost_reports() TO service_role;


--
-- Name: FUNCTION fn_list_pos_devices(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_list_pos_devices() FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_list_pos_devices() TO authenticated;
GRANT ALL ON FUNCTION public.fn_list_pos_devices() TO service_role;


--
-- Name: TABLE hnm_visual_quiz_questions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_visual_quiz_questions TO service_role;
GRANT ALL ON TABLE public.hnm_visual_quiz_questions TO anon;
GRANT ALL ON TABLE public.hnm_visual_quiz_questions TO authenticated;


--
-- Name: FUNCTION fn_list_visual_quiz_questions(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_list_visual_quiz_questions() FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_list_visual_quiz_questions() TO authenticated;
GRANT ALL ON FUNCTION public.fn_list_visual_quiz_questions() TO service_role;


--
-- Name: FUNCTION fn_manage_training_catalog(p_key uuid, p_id uuid, p_revision integer, p_title text, p_description text, p_archive boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_manage_training_catalog(p_key uuid, p_id uuid, p_revision integer, p_title text, p_description text, p_archive boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_manage_training_catalog(p_key uuid, p_id uuid, p_revision integer, p_title text, p_description text, p_archive boolean) TO authenticated;
GRANT ALL ON FUNCTION public.fn_manage_training_catalog(p_key uuid, p_id uuid, p_revision integer, p_title text, p_description text, p_archive boolean) TO service_role;


--
-- Name: FUNCTION fn_management_sources(p_start date, p_end date); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_management_sources(p_start date, p_end date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_management_sources(p_start date, p_end date) TO authenticated;
GRANT ALL ON FUNCTION public.fn_management_sources(p_start date, p_end date) TO service_role;


--
-- Name: FUNCTION fn_management_waste_summary(p_start date, p_end date); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_management_waste_summary(p_start date, p_end date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_management_waste_summary(p_start date, p_end date) TO authenticated;
GRANT ALL ON FUNCTION public.fn_management_waste_summary(p_start date, p_end date) TO service_role;


--
-- Name: FUNCTION fn_master02_guard_details(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_master02_guard_details() TO anon;
GRANT ALL ON FUNCTION public.fn_master02_guard_details() TO authenticated;
GRANT ALL ON FUNCTION public.fn_master02_guard_details() TO service_role;


--
-- Name: FUNCTION fn_master02_guard_header(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_master02_guard_header() TO anon;
GRANT ALL ON FUNCTION public.fn_master02_guard_header() TO authenticated;
GRANT ALL ON FUNCTION public.fn_master02_guard_header() TO service_role;


--
-- Name: FUNCTION fn_master02_quantity(p_norm numeric, p_servings numeric, p_recovery numeric, p_buffer numeric, p_package numeric); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_master02_quantity(p_norm numeric, p_servings numeric, p_recovery numeric, p_buffer numeric, p_package numeric) TO anon;
GRANT ALL ON FUNCTION public.fn_master02_quantity(p_norm numeric, p_servings numeric, p_recovery numeric, p_buffer numeric, p_package numeric) TO authenticated;
GRANT ALL ON FUNCTION public.fn_master02_quantity(p_norm numeric, p_servings numeric, p_recovery numeric, p_buffer numeric, p_package numeric) TO service_role;


--
-- Name: TABLE ccp_soft_gate_overrides; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.ccp_soft_gate_overrides TO anon;
GRANT ALL ON TABLE public.ccp_soft_gate_overrides TO authenticated;
GRANT ALL ON TABLE public.ccp_soft_gate_overrides TO service_role;


--
-- Name: FUNCTION fn_override_batch_qa_gate(p_batch_id uuid, p_gate_type text, p_override_reason text, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_override_batch_qa_gate(p_batch_id uuid, p_gate_type text, p_override_reason text, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_override_batch_qa_gate(p_batch_id uuid, p_gate_type text, p_override_reason text, p_idempotency_key uuid) TO anon;
GRANT ALL ON FUNCTION public.fn_override_batch_qa_gate(p_batch_id uuid, p_gate_type text, p_override_reason text, p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_override_batch_qa_gate(p_batch_id uuid, p_gate_type text, p_override_reason text, p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_pos_sync_status(p_date date, p_floor smallint); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_pos_sync_status(p_date date, p_floor smallint) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_pos_sync_status(p_date date, p_floor smallint) TO authenticated;
GRANT ALL ON FUNCTION public.fn_pos_sync_status(p_date date, p_floor smallint) TO service_role;


--
-- Name: FUNCTION fn_prepare_therapeutic_orders_bom_fefo(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_prepare_therapeutic_orders_bom_fefo(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_prepare_therapeutic_orders_bom_fefo(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_prepare_therapeutic_orders_bom_fefo(p_batch_id uuid, p_order_ids uuid[], p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_prevent_safety_record_delete(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_prevent_safety_record_delete() FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_prevent_safety_record_delete() TO service_role;


--
-- Name: FUNCTION fn_process_export(p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_process_export(p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_process_export(p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb) TO service_role;


--
-- Name: FUNCTION fn_process_export_fefo_internal(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_process_export_fefo_internal(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_process_export_fefo_internal(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) TO service_role;


--
-- Name: FUNCTION fn_process_export_fefo_v2(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_process_export_fefo_v2(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) TO anon;
GRANT ALL ON FUNCTION public.fn_process_export_fefo_v2(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) TO authenticated;
GRANT ALL ON FUNCTION public.fn_process_export_fefo_v2(p_idempotency_key uuid, p_export_code text, p_export_date date, p_export_type text, p_notes text, p_items jsonb, p_warehouses text[]) TO service_role;


--
-- Name: FUNCTION fn_receive_ingredient_batch(p_ingredient_id text, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_receive_ingredient_batch(p_ingredient_id text, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) TO anon;
GRANT ALL ON FUNCTION public.fn_receive_ingredient_batch(p_ingredient_id text, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) TO authenticated;
GRANT ALL ON FUNCTION public.fn_receive_ingredient_batch(p_ingredient_id text, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) TO service_role;


--
-- Name: FUNCTION fn_receive_ingredient_batch_v2(p_idempotency_key uuid, p_ingredient_id uuid, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_receive_ingredient_batch_v2(p_idempotency_key uuid, p_ingredient_id uuid, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_receive_ingredient_batch_v2(p_idempotency_key uuid, p_ingredient_id uuid, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) TO authenticated;
GRANT ALL ON FUNCTION public.fn_receive_ingredient_batch_v2(p_idempotency_key uuid, p_ingredient_id uuid, p_batch_code text, p_quantity numeric, p_expiry_date date, p_unit_cost numeric, p_received_at timestamp with time zone) TO service_role;


--
-- Name: FUNCTION fn_receive_po_and_create_debt(p_po_id text, p_supplier_id text, p_total_amount numeric, p_items jsonb, p_warehouse text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_receive_po_and_create_debt(p_po_id text, p_supplier_id text, p_total_amount numeric, p_items jsonb, p_warehouse text) TO anon;
GRANT ALL ON FUNCTION public.fn_receive_po_and_create_debt(p_po_id text, p_supplier_id text, p_total_amount numeric, p_items jsonb, p_warehouse text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_receive_po_and_create_debt(p_po_id text, p_supplier_id text, p_total_amount numeric, p_items jsonb, p_warehouse text) TO service_role;


--
-- Name: FUNCTION fn_receive_purchase_order(p_po_id uuid, p_received_items jsonb, p_idempotency_key text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_receive_purchase_order(p_po_id uuid, p_received_items jsonb, p_idempotency_key text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_receive_purchase_order(p_po_id uuid, p_received_items jsonb, p_idempotency_key text) TO service_role;


--
-- Name: TABLE hnm_aidet_evaluations; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_aidet_evaluations TO service_role;
GRANT ALL ON TABLE public.hnm_aidet_evaluations TO authenticated;
GRANT ALL ON TABLE public.hnm_aidet_evaluations TO anon;


--
-- Name: FUNCTION fn_record_aidet_evaluation(p_key uuid, p_staff_code text, p_scenario uuid, p_steps boolean[]); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_aidet_evaluation(p_key uuid, p_staff_code text, p_scenario uuid, p_steps boolean[]) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_aidet_evaluation(p_key uuid, p_staff_code text, p_scenario uuid, p_steps boolean[]) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_aidet_evaluation(p_key uuid, p_staff_code text, p_scenario uuid, p_steps boolean[]) TO service_role;


--
-- Name: TABLE hnm_canteen_pos_reconciliations; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_canteen_pos_reconciliations TO service_role;
GRANT ALL ON TABLE public.hnm_canteen_pos_reconciliations TO authenticated;
GRANT ALL ON TABLE public.hnm_canteen_pos_reconciliations TO anon;


--
-- Name: FUNCTION fn_record_canteen_reconciliation(p_key uuid, p_date date, p_floor smallint, p_opening numeric, p_cash numeric, p_transfer numeric); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_canteen_reconciliation(p_key uuid, p_date date, p_floor smallint, p_opening numeric, p_cash numeric, p_transfer numeric) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_canteen_reconciliation(p_key uuid, p_date date, p_floor smallint, p_opening numeric, p_cash numeric, p_transfer numeric) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_canteen_reconciliation(p_key uuid, p_date date, p_floor smallint, p_opening numeric, p_cash numeric, p_transfer numeric) TO service_role;


--
-- Name: TABLE hnm_ccp_logs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_ccp_logs TO anon;
GRANT ALL ON TABLE public.hnm_ccp_logs TO authenticated;
GRANT ALL ON TABLE public.hnm_ccp_logs TO service_role;


--
-- Name: FUNCTION fn_record_ccp_log(p_idempotency_key uuid, p_checkpoint_name text, p_target_min numeric, p_target_max numeric, p_recorded_value numeric, p_is_compliant boolean, p_corrective_action text, p_production_batch_id uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_ccp_log(p_idempotency_key uuid, p_checkpoint_name text, p_target_min numeric, p_target_max numeric, p_recorded_value numeric, p_is_compliant boolean, p_corrective_action text, p_production_batch_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_ccp_log(p_idempotency_key uuid, p_checkpoint_name text, p_target_min numeric, p_target_max numeric, p_recorded_value numeric, p_is_compliant boolean, p_corrective_action text, p_production_batch_id uuid) TO anon;
GRANT ALL ON FUNCTION public.fn_record_ccp_log(p_idempotency_key uuid, p_checkpoint_name text, p_target_min numeric, p_target_max numeric, p_recorded_value numeric, p_is_compliant boolean, p_corrective_action text, p_production_batch_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_ccp_log(p_idempotency_key uuid, p_checkpoint_name text, p_target_min numeric, p_target_max numeric, p_recorded_value numeric, p_is_compliant boolean, p_corrective_action text, p_production_batch_id uuid) TO service_role;


--
-- Name: FUNCTION fn_record_contract_addendum(p_contract_id uuid, p_key uuid, p_code text, p_title text, p_effective_from date, p_effective_to date, p_value_delta numeric, p_description text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_contract_addendum(p_contract_id uuid, p_key uuid, p_code text, p_title text, p_effective_from date, p_effective_to date, p_value_delta numeric, p_description text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_contract_addendum(p_contract_id uuid, p_key uuid, p_code text, p_title text, p_effective_from date, p_effective_to date, p_value_delta numeric, p_description text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_contract_addendum(p_contract_id uuid, p_key uuid, p_code text, p_title text, p_effective_from date, p_effective_to date, p_value_delta numeric, p_description text) TO service_role;


--
-- Name: TABLE hnm_csat_surveys; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_csat_surveys TO service_role;
GRANT ALL ON TABLE public.hnm_csat_surveys TO authenticated;
GRANT ALL ON TABLE public.hnm_csat_surveys TO anon;


--
-- Name: FUNCTION fn_record_csat_survey(p_key uuid, p_channel text, p_scores integer[]); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_csat_survey(p_key uuid, p_channel text, p_scores integer[]) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_csat_survey(p_key uuid, p_channel text, p_scores integer[]) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_csat_survey(p_key uuid, p_channel text, p_scores integer[]) TO service_role;


--
-- Name: TABLE hnm_food_cost_reports; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_food_cost_reports TO service_role;
GRANT ALL ON TABLE public.hnm_food_cost_reports TO authenticated;
GRANT ALL ON TABLE public.hnm_food_cost_reports TO anon;


--
-- Name: FUNCTION fn_record_food_cost_report(p_key uuid, p_kitchen text, p_date date, p_cost numeric, p_revenue numeric); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_food_cost_report(p_key uuid, p_kitchen text, p_date date, p_cost numeric, p_revenue numeric) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_food_cost_report(p_key uuid, p_kitchen text, p_date date, p_cost numeric, p_revenue numeric) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_food_cost_report(p_key uuid, p_kitchen text, p_date date, p_cost numeric, p_revenue numeric) TO service_role;


--
-- Name: FUNCTION fn_record_food_safety_incident(p_key uuid, p_type text, p_location text, p_description text, p_detected timestamp with time zone); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_food_safety_incident(p_key uuid, p_type text, p_location text, p_description text, p_detected timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_food_safety_incident(p_key uuid, p_type text, p_location text, p_description text, p_detected timestamp with time zone) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_food_safety_incident(p_key uuid, p_type text, p_location text, p_description text, p_detected timestamp with time zone) TO service_role;


--
-- Name: TABLE hnm_food_safety_logs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_food_safety_logs TO service_role;
GRANT ALL ON TABLE public.hnm_food_safety_logs TO authenticated;
GRANT ALL ON TABLE public.hnm_food_safety_logs TO anon;


--
-- Name: FUNCTION fn_record_food_safety_log(p_key uuid, p_type text, p_data jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_food_safety_log(p_key uuid, p_type text, p_data jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_food_safety_log(p_key uuid, p_type text, p_data jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_food_safety_log(p_key uuid, p_type text, p_data jsonb) TO service_role;


--
-- Name: FUNCTION fn_record_management_report(p_key uuid, p_kind text, p_payload jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_management_report(p_key uuid, p_kind text, p_payload jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_management_report(p_key uuid, p_kind text, p_payload jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_management_report(p_key uuid, p_kind text, p_payload jsonb) TO service_role;


--
-- Name: FUNCTION fn_record_sabl_delivery(p_order_id uuid, p_action text, p_payload jsonb, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_sabl_delivery(p_order_id uuid, p_action text, p_payload jsonb, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_sabl_delivery(p_order_id uuid, p_action text, p_payload jsonb, p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_sabl_delivery(p_order_id uuid, p_action text, p_payload jsonb, p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_record_sop_assessment(p_key uuid, p_staff_code text, p_total integer, p_correct integer, p_checklist boolean[], p_knockout boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_sop_assessment(p_key uuid, p_staff_code text, p_total integer, p_correct integer, p_checklist boolean[], p_knockout boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_sop_assessment(p_key uuid, p_staff_code text, p_total integer, p_correct integer, p_checklist boolean[], p_knockout boolean) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_sop_assessment(p_key uuid, p_staff_code text, p_total integer, p_correct integer, p_checklist boolean[], p_knockout boolean) TO service_role;


--
-- Name: TABLE hnm_storage_checks; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_storage_checks TO service_role;
GRANT ALL ON TABLE public.hnm_storage_checks TO authenticated;
GRANT ALL ON TABLE public.hnm_storage_checks TO anon;


--
-- Name: FUNCTION fn_record_storage_check(p_key uuid, p_data jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_storage_check(p_key uuid, p_data jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_storage_check(p_key uuid, p_data jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_storage_check(p_key uuid, p_data jsonb) TO service_role;


--
-- Name: TABLE hnm_storage_incidents; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_storage_incidents TO service_role;
GRANT ALL ON TABLE public.hnm_storage_incidents TO authenticated;
GRANT ALL ON TABLE public.hnm_storage_incidents TO anon;


--
-- Name: FUNCTION fn_record_storage_incident(p_key uuid, p_location text, p_description text, p_detected_at timestamp with time zone); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_storage_incident(p_key uuid, p_location text, p_description text, p_detected_at timestamp with time zone) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_storage_incident(p_key uuid, p_location text, p_description text, p_detected_at timestamp with time zone) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_storage_incident(p_key uuid, p_location text, p_description text, p_detected_at timestamp with time zone) TO service_role;


--
-- Name: FUNCTION fn_record_supplier_assessment(p_key uuid, p_supplier text, p_start date, p_end date, p_quality numeric, p_delivery numeric, p_cooperation numeric); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_supplier_assessment(p_key uuid, p_supplier text, p_start date, p_end date, p_quality numeric, p_delivery numeric, p_cooperation numeric) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_supplier_assessment(p_key uuid, p_supplier text, p_start date, p_end date, p_quality numeric, p_delivery numeric, p_cooperation numeric) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_supplier_assessment(p_key uuid, p_supplier text, p_start date, p_end date, p_quality numeric, p_delivery numeric, p_cooperation numeric) TO service_role;


--
-- Name: FUNCTION fn_record_supplier_ncr(p_key uuid, p_supplier text, p_code text, p_date date); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_supplier_ncr(p_key uuid, p_supplier text, p_code text, p_date date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_supplier_ncr(p_key uuid, p_supplier text, p_code text, p_date date) TO service_role;


--
-- Name: FUNCTION fn_record_supplier_ncr_in_warehouse(p_key uuid, p_supplier text, p_code text, p_date date, p_location text, p_description text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_supplier_ncr_in_warehouse(p_key uuid, p_supplier text, p_code text, p_date date, p_location text, p_description text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_supplier_ncr_in_warehouse(p_key uuid, p_supplier text, p_code text, p_date date, p_location text, p_description text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_supplier_ncr_in_warehouse(p_key uuid, p_supplier text, p_code text, p_date date, p_location text, p_description text) TO service_role;


--
-- Name: FUNCTION fn_record_three_step_inspection(p_idempotency_key uuid, p_step_type integer, p_dish_name text, p_production_batch_id uuid, p_sample_box_code text, p_sample_weight_ml numeric, p_storage_temp numeric, p_inspector_signature text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_three_step_inspection(p_idempotency_key uuid, p_step_type integer, p_dish_name text, p_production_batch_id uuid, p_sample_box_code text, p_sample_weight_ml numeric, p_storage_temp numeric, p_inspector_signature text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_three_step_inspection(p_idempotency_key uuid, p_step_type integer, p_dish_name text, p_production_batch_id uuid, p_sample_box_code text, p_sample_weight_ml numeric, p_storage_temp numeric, p_inspector_signature text) TO service_role;


--
-- Name: FUNCTION fn_record_three_step_inspection_v2(p_key uuid, p_step integer, p_dish text, p_batch uuid, p_box text, p_amount numeric, p_storage numeric, p_signature text, p_details jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_three_step_inspection_v2(p_key uuid, p_step integer, p_dish text, p_batch uuid, p_box text, p_amount numeric, p_storage numeric, p_signature text, p_details jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_three_step_inspection_v2(p_key uuid, p_step integer, p_dish text, p_batch uuid, p_box text, p_amount numeric, p_storage numeric, p_signature text, p_details jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_three_step_inspection_v2(p_key uuid, p_step integer, p_dish text, p_batch uuid, p_box text, p_amount numeric, p_storage numeric, p_signature text, p_details jsonb) TO service_role;


--
-- Name: TABLE hnm_visual_a1_scores; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_visual_a1_scores TO service_role;
GRANT ALL ON TABLE public.hnm_visual_a1_scores TO authenticated;
GRANT ALL ON TABLE public.hnm_visual_a1_scores TO anon;


--
-- Name: FUNCTION fn_record_visual_a1_score(p_key uuid, p_staff_code text, p_correct integer); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_record_visual_a1_score(p_key uuid, p_staff_code text, p_correct integer) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_record_visual_a1_score(p_key uuid, p_staff_code text, p_correct integer) TO authenticated;
GRANT ALL ON FUNCTION public.fn_record_visual_a1_score(p_key uuid, p_staff_code text, p_correct integer) TO service_role;


--
-- Name: FUNCTION fn_recover_pos_device(p_id uuid, p_secret text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_recover_pos_device(p_id uuid, p_secret text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_recover_pos_device(p_id uuid, p_secret text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_recover_pos_device(p_id uuid, p_secret text) TO service_role;


--
-- Name: FUNCTION fn_register_pos_device(p_id uuid, p_name text, p_floor smallint); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_register_pos_device(p_id uuid, p_name text, p_floor smallint) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_register_pos_device(p_id uuid, p_name text, p_floor smallint) TO authenticated;
GRANT ALL ON FUNCTION public.fn_register_pos_device(p_id uuid, p_name text, p_floor smallint) TO service_role;


--
-- Name: FUNCTION fn_revise_waste_quantity(p_key uuid, p_id uuid, p_revision integer, p_quantity numeric, p_reason text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_revise_waste_quantity(p_key uuid, p_id uuid, p_revision integer, p_quantity numeric, p_reason text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_revise_waste_quantity(p_key uuid, p_id uuid, p_revision integer, p_quantity numeric, p_reason text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_revise_waste_quantity(p_key uuid, p_id uuid, p_revision integer, p_quantity numeric, p_reason text) TO service_role;


--
-- Name: FUNCTION fn_save_stocktake_counts(p_session_id uuid, p_counts jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_save_stocktake_counts(p_session_id uuid, p_counts jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_save_stocktake_counts(p_session_id uuid, p_counts jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.fn_save_stocktake_counts(p_session_id uuid, p_counts jsonb) TO service_role;


--
-- Name: FUNCTION fn_save_visual_quiz_question(p_key uuid, p_id uuid, p_revision integer, p_prompt text, p_options text[], p_correct integer, p_archive boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_save_visual_quiz_question(p_key uuid, p_id uuid, p_revision integer, p_prompt text, p_options text[], p_correct integer, p_archive boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_save_visual_quiz_question(p_key uuid, p_id uuid, p_revision integer, p_prompt text, p_options text[], p_correct integer, p_archive boolean) TO authenticated;
GRANT ALL ON FUNCTION public.fn_save_visual_quiz_question(p_key uuid, p_id uuid, p_revision integer, p_prompt text, p_options text[], p_correct integer, p_archive boolean) TO service_role;


--
-- Name: FUNCTION fn_start_production(p_batch_id uuid, p_items jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_start_production(p_batch_id uuid, p_items jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_start_production(p_batch_id uuid, p_items jsonb) TO service_role;


--
-- Name: TABLE hnm_food_cost_rca_submissions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_food_cost_rca_submissions TO service_role;
GRANT ALL ON TABLE public.hnm_food_cost_rca_submissions TO authenticated;
GRANT ALL ON TABLE public.hnm_food_cost_rca_submissions TO anon;


--
-- Name: FUNCTION fn_submit_food_cost_rca(p_key uuid, p_report uuid, p_root text, p_corrective text, p_preventive text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_submit_food_cost_rca(p_key uuid, p_report uuid, p_root text, p_corrective text, p_preventive text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_submit_food_cost_rca(p_key uuid, p_report uuid, p_root text, p_corrective text, p_preventive text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_submit_food_cost_rca(p_key uuid, p_report uuid, p_root text, p_corrective text, p_preventive text) TO service_role;


--
-- Name: FUNCTION fn_submit_food_safety_rca(p_incident uuid, p_text text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_submit_food_safety_rca(p_incident uuid, p_text text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_submit_food_safety_rca(p_incident uuid, p_text text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_submit_food_safety_rca(p_incident uuid, p_text text) TO service_role;


--
-- Name: FUNCTION fn_submit_stocktake(p_session_id uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_submit_stocktake(p_session_id uuid) TO anon;
GRANT ALL ON FUNCTION public.fn_submit_stocktake(p_session_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_submit_stocktake(p_session_id uuid) TO service_role;


--
-- Name: TABLE hnm_visual_quiz_attempts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_visual_quiz_attempts TO service_role;
GRANT ALL ON TABLE public.hnm_visual_quiz_attempts TO anon;
GRANT ALL ON TABLE public.hnm_visual_quiz_attempts TO authenticated;


--
-- Name: FUNCTION fn_submit_visual_quiz(p_key uuid, p_staff text, p_answers jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_submit_visual_quiz(p_key uuid, p_staff text, p_answers jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_submit_visual_quiz(p_key uuid, p_staff text, p_answers jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.fn_submit_visual_quiz(p_key uuid, p_staff text, p_answers jsonb) TO service_role;


--
-- Name: FUNCTION fn_supplier_current_score(p_supplier text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_supplier_current_score(p_supplier text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_supplier_current_score(p_supplier text) TO authenticated;
GRANT ALL ON FUNCTION public.fn_supplier_current_score(p_supplier text) TO service_role;


--
-- Name: FUNCTION fn_supplier_po_guard(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.fn_supplier_po_guard() TO anon;
GRANT ALL ON FUNCTION public.fn_supplier_po_guard() TO authenticated;
GRANT ALL ON FUNCTION public.fn_supplier_po_guard() TO service_role;


--
-- Name: FUNCTION fn_update_therapeutic_order_status(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_update_therapeutic_order_status(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_update_therapeutic_order_status(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) TO authenticated;
GRANT ALL ON FUNCTION public.fn_update_therapeutic_order_status(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) TO service_role;


--
-- Name: FUNCTION fn_update_therapeutic_order_status_without_export(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.fn_update_therapeutic_order_status_without_export(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.fn_update_therapeutic_order_status_without_export(p_batch_id uuid, p_order_ids uuid[], p_target_status text, p_idempotency_key uuid) TO service_role;


--
-- Name: TABLE dishes; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.dishes TO anon;
GRANT ALL ON TABLE public.dishes TO authenticated;
GRANT ALL ON TABLE public.dishes TO service_role;


--
-- Name: FUNCTION get_all_dishes(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.get_all_dishes() TO anon;
GRANT ALL ON FUNCTION public.get_all_dishes() TO authenticated;
GRANT ALL ON FUNCTION public.get_all_dishes() TO service_role;


--
-- Name: FUNCTION get_user_role(user_id uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.get_user_role(user_id uuid) TO anon;
GRANT ALL ON FUNCTION public.get_user_role(user_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.get_user_role(user_id uuid) TO service_role;


--
-- Name: FUNCTION log_audit_event(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.log_audit_event() TO anon;
GRANT ALL ON FUNCTION public.log_audit_event() TO authenticated;
GRANT ALL ON FUNCTION public.log_audit_event() TO service_role;


--
-- Name: FUNCTION protect_delivered_therapeutic_order(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.protect_delivered_therapeutic_order() TO anon;
GRANT ALL ON FUNCTION public.protect_delivered_therapeutic_order() TO authenticated;
GRANT ALL ON FUNCTION public.protect_delivered_therapeutic_order() TO service_role;


--
-- Name: FUNCTION protect_therapeutic_batch(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.protect_therapeutic_batch() TO anon;
GRANT ALL ON FUNCTION public.protect_therapeutic_batch() TO authenticated;
GRANT ALL ON FUNCTION public.protect_therapeutic_batch() TO service_role;


--
-- Name: FUNCTION refresh_therapeutic_batch_target(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.refresh_therapeutic_batch_target() TO anon;
GRANT ALL ON FUNCTION public.refresh_therapeutic_batch_target() TO authenticated;
GRANT ALL ON FUNCTION public.refresh_therapeutic_batch_target() TO service_role;


--
-- Name: FUNCTION sync_dish_names(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.sync_dish_names() TO anon;
GRANT ALL ON FUNCTION public.sync_dish_names() TO authenticated;
GRANT ALL ON FUNCTION public.sync_dish_names() TO service_role;


--
-- Name: FUNCTION sync_ingredient_names(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.sync_ingredient_names() TO anon;
GRANT ALL ON FUNCTION public.sync_ingredient_names() TO authenticated;
GRANT ALL ON FUNCTION public.sync_ingredient_names() TO service_role;


--
-- Name: FUNCTION sync_product_names(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.sync_product_names() TO anon;
GRANT ALL ON FUNCTION public.sync_product_names() TO authenticated;
GRANT ALL ON FUNCTION public.sync_product_names() TO service_role;


--
-- Name: FUNCTION sync_staff_profiles(staff_data jsonb); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.sync_staff_profiles(staff_data jsonb) TO anon;
GRANT ALL ON FUNCTION public.sync_staff_profiles(staff_data jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.sync_staff_profiles(staff_data jsonb) TO service_role;


--
-- Name: FUNCTION sync_therapeutic_batch_status(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.sync_therapeutic_batch_status() TO anon;
GRANT ALL ON FUNCTION public.sync_therapeutic_batch_status() TO authenticated;
GRANT ALL ON FUNCTION public.sync_therapeutic_batch_status() TO service_role;


--
-- Name: FUNCTION validate_po_supplier_contract(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.validate_po_supplier_contract() FROM PUBLIC;
GRANT ALL ON FUNCTION public.validate_po_supplier_contract() TO anon;
GRANT ALL ON FUNCTION public.validate_po_supplier_contract() TO authenticated;
GRANT ALL ON FUNCTION public.validate_po_supplier_contract() TO service_role;


--
-- Name: FUNCTION apply_rls(wal jsonb, max_record_bytes integer); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.apply_rls(wal jsonb, max_record_bytes integer) TO postgres;
GRANT ALL ON FUNCTION realtime.apply_rls(wal jsonb, max_record_bytes integer) TO dashboard_user;
GRANT ALL ON FUNCTION realtime.apply_rls(wal jsonb, max_record_bytes integer) TO anon;
GRANT ALL ON FUNCTION realtime.apply_rls(wal jsonb, max_record_bytes integer) TO authenticated;
GRANT ALL ON FUNCTION realtime.apply_rls(wal jsonb, max_record_bytes integer) TO service_role;


--
-- Name: FUNCTION authorize(role_name text, topic_name text, claims text, sub text, headers text, read_extensions text[], write_extensions text[], OUT read_allowed boolean[], OUT write_allowed boolean[]); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.authorize(role_name text, topic_name text, claims text, sub text, headers text, read_extensions text[], write_extensions text[], OUT read_allowed boolean[], OUT write_allowed boolean[]) TO postgres;
GRANT ALL ON FUNCTION realtime.authorize(role_name text, topic_name text, claims text, sub text, headers text, read_extensions text[], write_extensions text[], OUT read_allowed boolean[], OUT write_allowed boolean[]) TO dashboard_user;


--
-- Name: FUNCTION broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text) TO postgres;
GRANT ALL ON FUNCTION realtime.broadcast_changes(topic_name text, event_name text, operation text, table_name text, table_schema text, new record, old record, level text) TO dashboard_user;


--
-- Name: FUNCTION build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]) TO postgres;
GRANT ALL ON FUNCTION realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]) TO dashboard_user;
GRANT ALL ON FUNCTION realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]) TO anon;
GRANT ALL ON FUNCTION realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]) TO authenticated;
GRANT ALL ON FUNCTION realtime.build_prepared_statement_sql(prepared_statement_name text, entity regclass, columns realtime.wal_column[]) TO service_role;


--
-- Name: FUNCTION "cast"(val text, type_ regtype); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime."cast"(val text, type_ regtype) TO postgres;
GRANT ALL ON FUNCTION realtime."cast"(val text, type_ regtype) TO dashboard_user;
GRANT ALL ON FUNCTION realtime."cast"(val text, type_ regtype) TO anon;
GRANT ALL ON FUNCTION realtime."cast"(val text, type_ regtype) TO authenticated;
GRANT ALL ON FUNCTION realtime."cast"(val text, type_ regtype) TO service_role;


--
-- Name: FUNCTION check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text) TO postgres;
GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text) TO dashboard_user;
GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text) TO anon;
GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text) TO authenticated;
GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text) TO service_role;


--
-- Name: FUNCTION check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean) TO postgres;
GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean) TO dashboard_user;
GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean) TO anon;
GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean) TO authenticated;
GRANT ALL ON FUNCTION realtime.check_equality_op(op realtime.equality_op, type_ regtype, val_1 text, val_2 text, negate boolean) TO service_role;


--
-- Name: FUNCTION filters_hash(filters realtime.user_defined_filter[]); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.filters_hash(filters realtime.user_defined_filter[]) TO postgres;
GRANT ALL ON FUNCTION realtime.filters_hash(filters realtime.user_defined_filter[]) TO dashboard_user;
GRANT ALL ON FUNCTION realtime.filters_hash(filters realtime.user_defined_filter[]) TO anon;
GRANT ALL ON FUNCTION realtime.filters_hash(filters realtime.user_defined_filter[]) TO authenticated;
GRANT ALL ON FUNCTION realtime.filters_hash(filters realtime.user_defined_filter[]) TO service_role;


--
-- Name: FUNCTION is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]) TO postgres;
GRANT ALL ON FUNCTION realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]) TO dashboard_user;
GRANT ALL ON FUNCTION realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]) TO anon;
GRANT ALL ON FUNCTION realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]) TO authenticated;
GRANT ALL ON FUNCTION realtime.is_visible_through_filters(columns realtime.wal_column[], filters realtime.user_defined_filter[]) TO service_role;


--
-- Name: FUNCTION list_changes(publication name, slot_name name, max_changes integer, max_record_bytes integer); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.list_changes(publication name, slot_name name, max_changes integer, max_record_bytes integer) TO postgres;
GRANT ALL ON FUNCTION realtime.list_changes(publication name, slot_name name, max_changes integer, max_record_bytes integer) TO dashboard_user;


--
-- Name: FUNCTION list_changes_sync(publication name, slot_name name, max_changes integer, max_record_bytes integer); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.list_changes_sync(publication name, slot_name name, max_changes integer, max_record_bytes integer) TO postgres;
GRANT ALL ON FUNCTION realtime.list_changes_sync(publication name, slot_name name, max_changes integer, max_record_bytes integer) TO dashboard_user;


--
-- Name: FUNCTION quote_wal2json(entity regclass); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.quote_wal2json(entity regclass) TO postgres;
GRANT ALL ON FUNCTION realtime.quote_wal2json(entity regclass) TO dashboard_user;
GRANT ALL ON FUNCTION realtime.quote_wal2json(entity regclass) TO anon;
GRANT ALL ON FUNCTION realtime.quote_wal2json(entity regclass) TO authenticated;
GRANT ALL ON FUNCTION realtime.quote_wal2json(entity regclass) TO service_role;


--
-- Name: FUNCTION send(payload jsonb, event text, topic text, private boolean); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.send(payload jsonb, event text, topic text, private boolean) TO postgres;
GRANT ALL ON FUNCTION realtime.send(payload jsonb, event text, topic text, private boolean) TO dashboard_user;


--
-- Name: FUNCTION send_binary(payload bytea, event text, topic text, private boolean); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.send_binary(payload bytea, event text, topic text, private boolean) TO postgres;
GRANT ALL ON FUNCTION realtime.send_binary(payload bytea, event text, topic text, private boolean) TO dashboard_user;


--
-- Name: FUNCTION settled_changes(slot_name name, max_changes integer, VARIADIC opts text[]); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.settled_changes(slot_name name, max_changes integer, VARIADIC opts text[]) TO postgres;
GRANT ALL ON FUNCTION realtime.settled_changes(slot_name name, max_changes integer, VARIADIC opts text[]) TO dashboard_user;


--
-- Name: FUNCTION subscription_check_filters(); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.subscription_check_filters() TO postgres;
GRANT ALL ON FUNCTION realtime.subscription_check_filters() TO dashboard_user;
GRANT ALL ON FUNCTION realtime.subscription_check_filters() TO anon;
GRANT ALL ON FUNCTION realtime.subscription_check_filters() TO authenticated;
GRANT ALL ON FUNCTION realtime.subscription_check_filters() TO service_role;


--
-- Name: FUNCTION to_regrole(role_name text); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.to_regrole(role_name text) TO postgres;
GRANT ALL ON FUNCTION realtime.to_regrole(role_name text) TO dashboard_user;
GRANT ALL ON FUNCTION realtime.to_regrole(role_name text) TO anon;
GRANT ALL ON FUNCTION realtime.to_regrole(role_name text) TO authenticated;
GRANT ALL ON FUNCTION realtime.to_regrole(role_name text) TO service_role;


--
-- Name: FUNCTION topic(); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.topic() TO postgres;
GRANT ALL ON FUNCTION realtime.topic() TO dashboard_user;


--
-- Name: FUNCTION wal2json_escape_identifier(name text); Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON FUNCTION realtime.wal2json_escape_identifier(name text) TO postgres;
GRANT ALL ON FUNCTION realtime.wal2json_escape_identifier(name text) TO dashboard_user;


--
-- Name: FUNCTION delete_lifecycle_objects(object_ids uuid[]); Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

REVOKE ALL ON FUNCTION storage.delete_lifecycle_objects(object_ids uuid[]) FROM PUBLIC;
GRANT ALL ON FUNCTION storage.delete_lifecycle_objects(object_ids uuid[]) TO postgres;
GRANT ALL ON FUNCTION storage.delete_lifecycle_objects(object_ids uuid[]) TO service_role;


--
-- Name: FUNCTION protect_active_lifecycle_states(); Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

REVOKE ALL ON FUNCTION storage.protect_active_lifecycle_states() FROM PUBLIC;


--
-- Name: FUNCTION reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean); Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

REVOKE ALL ON FUNCTION storage.reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION storage.reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean) TO postgres;
GRANT ALL ON FUNCTION storage.reconcile_lifecycle_state(target_bucket_id text, policy_changed boolean) TO service_role;


--
-- Name: FUNCTION wake_lifecycle_state(); Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

REVOKE ALL ON FUNCTION storage.wake_lifecycle_state() FROM PUBLIC;


--
-- Name: FUNCTION _crypto_aead_det_decrypt(message bytea, additional bytea, key_id bigint, context bytea, nonce bytea); Type: ACL; Schema: vault; Owner: supabase_admin
--

GRANT ALL ON FUNCTION vault._crypto_aead_det_decrypt(message bytea, additional bytea, key_id bigint, context bytea, nonce bytea) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION vault._crypto_aead_det_decrypt(message bytea, additional bytea, key_id bigint, context bytea, nonce bytea) TO service_role;


--
-- Name: FUNCTION create_secret(new_secret text, new_name text, new_description text, new_key_id uuid); Type: ACL; Schema: vault; Owner: supabase_admin
--

GRANT ALL ON FUNCTION vault.create_secret(new_secret text, new_name text, new_description text, new_key_id uuid) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION vault.create_secret(new_secret text, new_name text, new_description text, new_key_id uuid) TO service_role;


--
-- Name: FUNCTION update_secret(secret_id uuid, new_secret text, new_name text, new_description text, new_key_id uuid); Type: ACL; Schema: vault; Owner: supabase_admin
--

GRANT ALL ON FUNCTION vault.update_secret(secret_id uuid, new_secret text, new_name text, new_description text, new_key_id uuid) TO postgres WITH GRANT OPTION;
GRANT ALL ON FUNCTION vault.update_secret(secret_id uuid, new_secret text, new_name text, new_description text, new_key_id uuid) TO service_role;


--
-- Name: TABLE audit_log_entries; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.audit_log_entries TO dashboard_user;
GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.audit_log_entries TO postgres;
GRANT SELECT ON TABLE auth.audit_log_entries TO postgres WITH GRANT OPTION;


--
-- Name: TABLE custom_oauth_providers; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.custom_oauth_providers TO postgres;
GRANT ALL ON TABLE auth.custom_oauth_providers TO dashboard_user;


--
-- Name: TABLE flow_state; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.flow_state TO postgres;
GRANT SELECT ON TABLE auth.flow_state TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.flow_state TO dashboard_user;


--
-- Name: TABLE identities; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.identities TO postgres;
GRANT SELECT ON TABLE auth.identities TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.identities TO dashboard_user;


--
-- Name: TABLE instances; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.instances TO dashboard_user;
GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.instances TO postgres;
GRANT SELECT ON TABLE auth.instances TO postgres WITH GRANT OPTION;


--
-- Name: TABLE mfa_amr_claims; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.mfa_amr_claims TO postgres;
GRANT SELECT ON TABLE auth.mfa_amr_claims TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.mfa_amr_claims TO dashboard_user;


--
-- Name: TABLE mfa_challenges; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.mfa_challenges TO postgres;
GRANT SELECT ON TABLE auth.mfa_challenges TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.mfa_challenges TO dashboard_user;


--
-- Name: TABLE mfa_factors; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.mfa_factors TO postgres;
GRANT SELECT ON TABLE auth.mfa_factors TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.mfa_factors TO dashboard_user;


--
-- Name: TABLE mfa_recovery_code_sets; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.mfa_recovery_code_sets TO postgres;
GRANT ALL ON TABLE auth.mfa_recovery_code_sets TO dashboard_user;


--
-- Name: TABLE mfa_recovery_codes; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.mfa_recovery_codes TO postgres;
GRANT ALL ON TABLE auth.mfa_recovery_codes TO dashboard_user;


--
-- Name: TABLE oauth_authorizations; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.oauth_authorizations TO postgres;
GRANT ALL ON TABLE auth.oauth_authorizations TO dashboard_user;


--
-- Name: TABLE oauth_client_states; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.oauth_client_states TO postgres;
GRANT ALL ON TABLE auth.oauth_client_states TO dashboard_user;


--
-- Name: TABLE oauth_clients; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.oauth_clients TO postgres;
GRANT ALL ON TABLE auth.oauth_clients TO dashboard_user;


--
-- Name: TABLE oauth_consents; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.oauth_consents TO postgres;
GRANT ALL ON TABLE auth.oauth_consents TO dashboard_user;


--
-- Name: TABLE one_time_tokens; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.one_time_tokens TO postgres;
GRANT SELECT ON TABLE auth.one_time_tokens TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.one_time_tokens TO dashboard_user;


--
-- Name: TABLE refresh_tokens; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.refresh_tokens TO dashboard_user;
GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.refresh_tokens TO postgres;
GRANT SELECT ON TABLE auth.refresh_tokens TO postgres WITH GRANT OPTION;


--
-- Name: SEQUENCE refresh_tokens_id_seq; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON SEQUENCE auth.refresh_tokens_id_seq TO dashboard_user;
GRANT ALL ON SEQUENCE auth.refresh_tokens_id_seq TO postgres;


--
-- Name: TABLE saml_providers; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.saml_providers TO postgres;
GRANT SELECT ON TABLE auth.saml_providers TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.saml_providers TO dashboard_user;


--
-- Name: TABLE saml_relay_states; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.saml_relay_states TO postgres;
GRANT SELECT ON TABLE auth.saml_relay_states TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.saml_relay_states TO dashboard_user;


--
-- Name: TABLE schema_migrations; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT SELECT ON TABLE auth.schema_migrations TO postgres WITH GRANT OPTION;


--
-- Name: TABLE scim_tokens; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.scim_tokens TO postgres;
GRANT ALL ON TABLE auth.scim_tokens TO dashboard_user;


--
-- Name: TABLE scim_users; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.scim_users TO postgres;
GRANT ALL ON TABLE auth.scim_users TO dashboard_user;


--
-- Name: TABLE sessions; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.sessions TO postgres;
GRANT SELECT ON TABLE auth.sessions TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.sessions TO dashboard_user;


--
-- Name: TABLE sso_domains; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.sso_domains TO postgres;
GRANT SELECT ON TABLE auth.sso_domains TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.sso_domains TO dashboard_user;


--
-- Name: TABLE sso_providers; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.sso_providers TO postgres;
GRANT SELECT ON TABLE auth.sso_providers TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE auth.sso_providers TO dashboard_user;


--
-- Name: TABLE users; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.users TO dashboard_user;
GRANT INSERT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE auth.users TO postgres;
GRANT SELECT ON TABLE auth.users TO postgres WITH GRANT OPTION;


--
-- Name: TABLE webauthn_challenges; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.webauthn_challenges TO postgres;
GRANT ALL ON TABLE auth.webauthn_challenges TO dashboard_user;


--
-- Name: TABLE webauthn_credentials; Type: ACL; Schema: auth; Owner: supabase_auth_admin
--

GRANT ALL ON TABLE auth.webauthn_credentials TO postgres;
GRANT ALL ON TABLE auth.webauthn_credentials TO dashboard_user;


--
-- Name: TABLE pg_stat_statements; Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON TABLE extensions.pg_stat_statements FROM postgres;
GRANT ALL ON TABLE extensions.pg_stat_statements TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE extensions.pg_stat_statements TO dashboard_user;


--
-- Name: TABLE pg_stat_statements_info; Type: ACL; Schema: extensions; Owner: postgres
--

REVOKE ALL ON TABLE extensions.pg_stat_statements_info FROM postgres;
GRANT ALL ON TABLE extensions.pg_stat_statements_info TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE extensions.pg_stat_statements_info TO dashboard_user;


--
-- Name: TABLE accounting_locks; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.accounting_locks TO anon;
GRANT ALL ON TABLE public.accounting_locks TO authenticated;
GRANT ALL ON TABLE public.accounting_locks TO service_role;


--
-- Name: TABLE accounting_periods; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.accounting_periods TO anon;
GRANT ALL ON TABLE public.accounting_periods TO authenticated;
GRANT ALL ON TABLE public.accounting_periods TO service_role;


--
-- Name: TABLE audit_logs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.audit_logs TO anon;
GRANT ALL ON TABLE public.audit_logs TO authenticated;
GRANT ALL ON TABLE public.audit_logs TO service_role;


--
-- Name: TABLE audit_logs_default; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.audit_logs_default TO anon;
GRANT ALL ON TABLE public.audit_logs_default TO authenticated;
GRANT ALL ON TABLE public.audit_logs_default TO service_role;


--
-- Name: TABLE branches; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.branches TO anon;
GRANT ALL ON TABLE public.branches TO authenticated;
GRANT ALL ON TABLE public.branches TO service_role;


--
-- Name: TABLE confidential_supplier_contracts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.confidential_supplier_contracts TO service_role;
GRANT SELECT ON TABLE public.confidential_supplier_contracts TO authenticated;


--
-- Name: TABLE daily_operating_costs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.daily_operating_costs TO anon;
GRANT ALL ON TABLE public.daily_operating_costs TO authenticated;
GRANT ALL ON TABLE public.daily_operating_costs TO service_role;


--
-- Name: TABLE dish_bom_items; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.dish_bom_items TO service_role;
GRANT SELECT ON TABLE public.dish_bom_items TO authenticated;


--
-- Name: TABLE dish_bom_versions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.dish_bom_versions TO service_role;
GRANT SELECT ON TABLE public.dish_bom_versions TO authenticated;


--
-- Name: TABLE document_folders; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.document_folders TO anon;
GRANT ALL ON TABLE public.document_folders TO authenticated;
GRANT ALL ON TABLE public.document_folders TO service_role;


--
-- Name: TABLE document_lines; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.document_lines TO anon;
GRANT ALL ON TABLE public.document_lines TO authenticated;
GRANT ALL ON TABLE public.document_lines TO service_role;


--
-- Name: TABLE document_metadata; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.document_metadata TO anon;
GRANT ALL ON TABLE public.document_metadata TO authenticated;
GRANT ALL ON TABLE public.document_metadata TO service_role;


--
-- Name: TABLE document_sequences; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.document_sequences TO anon;
GRANT ALL ON TABLE public.document_sequences TO authenticated;
GRANT ALL ON TABLE public.document_sequences TO service_role;


--
-- Name: TABLE documents; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.documents TO anon;
GRANT ALL ON TABLE public.documents TO authenticated;
GRANT ALL ON TABLE public.documents TO service_role;


--
-- Name: TABLE fefo_export_allocations; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.fefo_export_allocations TO service_role;


--
-- Name: TABLE fefo_export_requests; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.fefo_export_requests TO service_role;


--
-- Name: TABLE hnm_approval_requests; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_approval_requests TO anon;
GRANT ALL ON TABLE public.hnm_approval_requests TO authenticated;
GRANT ALL ON TABLE public.hnm_approval_requests TO service_role;


--
-- Name: TABLE hnm_attendance; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_attendance TO anon;
GRANT ALL ON TABLE public.hnm_attendance TO authenticated;
GRANT ALL ON TABLE public.hnm_attendance TO service_role;


--
-- Name: TABLE hnm_audit_logs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_audit_logs TO anon;
GRANT ALL ON TABLE public.hnm_audit_logs TO authenticated;
GRANT ALL ON TABLE public.hnm_audit_logs TO service_role;


--
-- Name: TABLE hnm_candidates; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_candidates TO anon;
GRANT ALL ON TABLE public.hnm_candidates TO authenticated;
GRANT ALL ON TABLE public.hnm_candidates TO service_role;


--
-- Name: TABLE hnm_canteen_shifts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_canteen_shifts TO anon;
GRANT ALL ON TABLE public.hnm_canteen_shifts TO authenticated;
GRANT ALL ON TABLE public.hnm_canteen_shifts TO service_role;


--
-- Name: TABLE hnm_contract_addenda; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_contract_addenda TO service_role;
GRANT ALL ON TABLE public.hnm_contract_addenda TO authenticated;
GRANT ALL ON TABLE public.hnm_contract_addenda TO anon;


--
-- Name: TABLE hnm_contracts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_contracts TO anon;
GRANT ALL ON TABLE public.hnm_contracts TO authenticated;
GRANT ALL ON TABLE public.hnm_contracts TO service_role;


--
-- Name: TABLE hnm_correspondences; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_correspondences TO anon;
GRANT ALL ON TABLE public.hnm_correspondences TO authenticated;
GRANT ALL ON TABLE public.hnm_correspondences TO service_role;


--
-- Name: TABLE hnm_csat_corrections; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_csat_corrections TO service_role;
GRANT ALL ON TABLE public.hnm_csat_corrections TO anon;
GRANT ALL ON TABLE public.hnm_csat_corrections TO authenticated;


--
-- Name: TABLE hnm_daily_menus; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_daily_menus TO anon;
GRANT ALL ON TABLE public.hnm_daily_menus TO authenticated;
GRANT ALL ON TABLE public.hnm_daily_menus TO service_role;


--
-- Name: TABLE hnm_departments; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_departments TO anon;
GRANT ALL ON TABLE public.hnm_departments TO authenticated;
GRANT ALL ON TABLE public.hnm_departments TO service_role;


--
-- Name: TABLE hnm_diets; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_diets TO anon;
GRANT ALL ON TABLE public.hnm_diets TO authenticated;
GRANT ALL ON TABLE public.hnm_diets TO service_role;


--
-- Name: TABLE hnm_dish_bom; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_dish_bom TO anon;
GRANT ALL ON TABLE public.hnm_dish_bom TO authenticated;
GRANT ALL ON TABLE public.hnm_dish_bom TO service_role;


--
-- Name: TABLE hnm_dish_boms; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_dish_boms TO anon;
GRANT ALL ON TABLE public.hnm_dish_boms TO authenticated;
GRANT ALL ON TABLE public.hnm_dish_boms TO service_role;


--
-- Name: TABLE hnm_dishes; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_dishes TO anon;
GRANT ALL ON TABLE public.hnm_dishes TO authenticated;
GRANT ALL ON TABLE public.hnm_dishes TO service_role;


--
-- Name: TABLE hnm_distribution_history; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_distribution_history TO anon;
GRANT ALL ON TABLE public.hnm_distribution_history TO authenticated;
GRANT ALL ON TABLE public.hnm_distribution_history TO service_role;


--
-- Name: TABLE hnm_distribution_logs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_distribution_logs TO anon;
GRANT ALL ON TABLE public.hnm_distribution_logs TO authenticated;
GRANT ALL ON TABLE public.hnm_distribution_logs TO service_role;


--
-- Name: TABLE hnm_documents_repository; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_documents_repository TO anon;
GRANT ALL ON TABLE public.hnm_documents_repository TO authenticated;
GRANT ALL ON TABLE public.hnm_documents_repository TO service_role;


--
-- Name: TABLE hnm_food_cost_actions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_food_cost_actions TO service_role;
GRANT ALL ON TABLE public.hnm_food_cost_actions TO authenticated;
GRANT ALL ON TABLE public.hnm_food_cost_actions TO anon;


--
-- Name: TABLE hnm_food_safety_alerts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_food_safety_alerts TO service_role;
GRANT ALL ON TABLE public.hnm_food_safety_alerts TO authenticated;
GRANT ALL ON TABLE public.hnm_food_safety_alerts TO anon;


--
-- Name: TABLE hnm_incidents; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_incidents TO anon;
GRANT ALL ON TABLE public.hnm_incidents TO authenticated;
GRANT ALL ON TABLE public.hnm_incidents TO service_role;


--
-- Name: TABLE hnm_inventory_transactions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_inventory_transactions TO anon;
GRANT ALL ON TABLE public.hnm_inventory_transactions TO authenticated;
GRANT ALL ON TABLE public.hnm_inventory_transactions TO service_role;


--
-- Name: TABLE hnm_management_report_changes; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_management_report_changes TO service_role;
GRANT ALL ON TABLE public.hnm_management_report_changes TO authenticated;
GRANT ALL ON TABLE public.hnm_management_report_changes TO anon;


--
-- Name: TABLE hnm_meal_distributions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_meal_distributions TO anon;
GRANT ALL ON TABLE public.hnm_meal_distributions TO authenticated;
GRANT ALL ON TABLE public.hnm_meal_distributions TO service_role;


--
-- Name: TABLE hnm_menu_items; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_menu_items TO anon;
GRANT ALL ON TABLE public.hnm_menu_items TO authenticated;
GRANT ALL ON TABLE public.hnm_menu_items TO service_role;


--
-- Name: TABLE hnm_menus; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_menus TO anon;
GRANT ALL ON TABLE public.hnm_menus TO authenticated;
GRANT ALL ON TABLE public.hnm_menus TO service_role;


--
-- Name: TABLE hnm_payroll; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_payroll TO anon;
GRANT ALL ON TABLE public.hnm_payroll TO authenticated;
GRANT ALL ON TABLE public.hnm_payroll TO service_role;


--
-- Name: TABLE hnm_payrolls; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_payrolls TO anon;
GRANT ALL ON TABLE public.hnm_payrolls TO authenticated;
GRANT ALL ON TABLE public.hnm_payrolls TO service_role;


--
-- Name: TABLE hnm_pos_device_credentials; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_pos_device_credentials TO service_role;
GRANT ALL ON TABLE public.hnm_pos_device_credentials TO anon;
GRANT ALL ON TABLE public.hnm_pos_device_credentials TO authenticated;


--
-- Name: TABLE hnm_pos_device_sync_status; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_pos_device_sync_status TO service_role;
GRANT ALL ON TABLE public.hnm_pos_device_sync_status TO anon;
GRANT ALL ON TABLE public.hnm_pos_device_sync_status TO authenticated;


--
-- Name: TABLE hnm_pos_orders; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_pos_orders TO anon;
GRANT ALL ON TABLE public.hnm_pos_orders TO authenticated;
GRANT ALL ON TABLE public.hnm_pos_orders TO service_role;


--
-- Name: TABLE hnm_products; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_products TO anon;
GRANT ALL ON TABLE public.hnm_products TO authenticated;
GRANT ALL ON TABLE public.hnm_products TO service_role;


--
-- Name: TABLE hnm_recruitment_campaigns; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_recruitment_campaigns TO anon;
GRANT ALL ON TABLE public.hnm_recruitment_campaigns TO authenticated;
GRANT ALL ON TABLE public.hnm_recruitment_campaigns TO service_role;


--
-- Name: TABLE hnm_salary_scales; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_salary_scales TO anon;
GRANT ALL ON TABLE public.hnm_salary_scales TO authenticated;
GRANT ALL ON TABLE public.hnm_salary_scales TO service_role;


--
-- Name: TABLE hnm_staff_profiles; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_staff_profiles TO anon;
GRANT ALL ON TABLE public.hnm_staff_profiles TO authenticated;
GRANT ALL ON TABLE public.hnm_staff_profiles TO service_role;


--
-- Name: TABLE hnm_staffs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_staffs TO anon;
GRANT ALL ON TABLE public.hnm_staffs TO authenticated;
GRANT ALL ON TABLE public.hnm_staffs TO service_role;


--
-- Name: TABLE hnm_stocktake_audit_logs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_stocktake_audit_logs TO service_role;
GRANT ALL ON TABLE public.hnm_stocktake_audit_logs TO authenticated;
GRANT ALL ON TABLE public.hnm_stocktake_audit_logs TO anon;


--
-- Name: TABLE hnm_stocktake_lines; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_stocktake_lines TO service_role;
GRANT ALL ON TABLE public.hnm_stocktake_lines TO authenticated;
GRANT ALL ON TABLE public.hnm_stocktake_lines TO anon;


--
-- Name: TABLE hnm_stocktake_sessions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_stocktake_sessions TO service_role;
GRANT ALL ON TABLE public.hnm_stocktake_sessions TO authenticated;
GRANT ALL ON TABLE public.hnm_stocktake_sessions TO anon;


--
-- Name: TABLE hnm_supplier_assessments; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_supplier_assessments TO service_role;
GRANT ALL ON TABLE public.hnm_supplier_assessments TO authenticated;
GRANT ALL ON TABLE public.hnm_supplier_assessments TO anon;


--
-- Name: TABLE hnm_supplier_ncr; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_supplier_ncr TO service_role;
GRANT ALL ON TABLE public.hnm_supplier_ncr TO authenticated;
GRANT ALL ON TABLE public.hnm_supplier_ncr TO anon;


--
-- Name: TABLE hnm_supplier_price_positions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_supplier_price_positions TO service_role;
GRANT ALL ON TABLE public.hnm_supplier_price_positions TO anon;
GRANT ALL ON TABLE public.hnm_supplier_price_positions TO authenticated;


--
-- Name: TABLE hnm_surveys; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_surveys TO anon;
GRANT ALL ON TABLE public.hnm_surveys TO authenticated;
GRANT ALL ON TABLE public.hnm_surveys TO service_role;


--
-- Name: TABLE hnm_therapeutic_orders; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_therapeutic_orders TO anon;
GRANT ALL ON TABLE public.hnm_therapeutic_orders TO authenticated;
GRANT ALL ON TABLE public.hnm_therapeutic_orders TO service_role;


--
-- Name: TABLE hnm_training_catalog_changes; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_training_catalog_changes TO service_role;
GRANT ALL ON TABLE public.hnm_training_catalog_changes TO anon;
GRANT ALL ON TABLE public.hnm_training_catalog_changes TO authenticated;


--
-- Name: TABLE hnm_violations; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_violations TO anon;
GRANT ALL ON TABLE public.hnm_violations TO authenticated;
GRANT ALL ON TABLE public.hnm_violations TO service_role;


--
-- Name: TABLE hnm_visual_quiz_changes; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_visual_quiz_changes TO service_role;
GRANT ALL ON TABLE public.hnm_visual_quiz_changes TO anon;
GRANT ALL ON TABLE public.hnm_visual_quiz_changes TO authenticated;


--
-- Name: TABLE hnm_waste_archive_log; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_waste_archive_log TO service_role;
GRANT ALL ON TABLE public.hnm_waste_archive_log TO authenticated;
GRANT ALL ON TABLE public.hnm_waste_archive_log TO anon;


--
-- Name: TABLE hnm_waste_revisions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.hnm_waste_revisions TO service_role;
GRANT ALL ON TABLE public.hnm_waste_revisions TO authenticated;
GRANT ALL ON TABLE public.hnm_waste_revisions TO anon;


--
-- Name: TABLE ingredient_receipt_requests; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.ingredient_receipt_requests TO service_role;


--
-- Name: TABLE ingredients; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.ingredients TO anon;
GRANT ALL ON TABLE public.ingredients TO authenticated;
GRANT ALL ON TABLE public.ingredients TO service_role;


--
-- Name: TABLE inventory_batches; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.inventory_batches TO anon;
GRANT SELECT,REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.inventory_batches TO authenticated;
GRANT ALL ON TABLE public.inventory_batches TO service_role;


--
-- Name: TABLE outbox_events; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.outbox_events TO anon;
GRANT ALL ON TABLE public.outbox_events TO authenticated;
GRANT ALL ON TABLE public.outbox_events TO service_role;


--
-- Name: TABLE products; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.products TO anon;
GRANT ALL ON TABLE public.products TO authenticated;
GRANT ALL ON TABLE public.products TO service_role;


--
-- Name: TABLE purchase_order_details; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.purchase_order_details TO anon;
GRANT ALL ON TABLE public.purchase_order_details TO authenticated;
GRANT ALL ON TABLE public.purchase_order_details TO service_role;


--
-- Name: TABLE purchase_order_items; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.purchase_order_items TO anon;
GRANT ALL ON TABLE public.purchase_order_items TO authenticated;
GRANT ALL ON TABLE public.purchase_order_items TO service_role;


--
-- Name: TABLE purchase_orders; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.purchase_orders TO anon;
GRANT ALL ON TABLE public.purchase_orders TO authenticated;
GRANT ALL ON TABLE public.purchase_orders TO service_role;


--
-- Name: TABLE role_permissions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.role_permissions TO anon;
GRANT ALL ON TABLE public.role_permissions TO authenticated;
GRANT ALL ON TABLE public.role_permissions TO service_role;


--
-- Name: TABLE sabl_delivery_actions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.sabl_delivery_actions TO service_role;


--
-- Name: TABLE sabl_delivery_incidents; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.sabl_delivery_incidents TO service_role;


--
-- Name: TABLE sabl_delivery_records; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.sabl_delivery_records TO service_role;
GRANT SELECT ON TABLE public.sabl_delivery_records TO authenticated;


--
-- Name: TABLE sales_transactions; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.sales_transactions TO anon;
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.sales_transactions TO authenticated;
GRANT ALL ON TABLE public.sales_transactions TO service_role;


--
-- Name: TABLE settings; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.settings TO anon;
GRANT ALL ON TABLE public.settings TO authenticated;
GRANT ALL ON TABLE public.settings TO service_role;


--
-- Name: TABLE shifts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.shifts TO anon;
GRANT ALL ON TABLE public.shifts TO authenticated;
GRANT ALL ON TABLE public.shifts TO service_role;


--
-- Name: TABLE staff; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.staff TO anon;
GRANT ALL ON TABLE public.staff TO authenticated;
GRANT ALL ON TABLE public.staff TO service_role;


--
-- Name: TABLE stock_exports; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.stock_exports TO anon;
GRANT SELECT,REFERENCES,TRIGGER,TRUNCATE,MAINTAIN ON TABLE public.stock_exports TO authenticated;
GRANT ALL ON TABLE public.stock_exports TO service_role;


--
-- Name: TABLE supplier_debts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.supplier_debts TO anon;
GRANT ALL ON TABLE public.supplier_debts TO authenticated;
GRANT ALL ON TABLE public.supplier_debts TO service_role;


--
-- Name: TABLE supplier_payables; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.supplier_payables TO authenticated;
GRANT ALL ON TABLE public.supplier_payables TO service_role;


--
-- Name: TABLE supplier_payments; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.supplier_payments TO anon;
GRANT ALL ON TABLE public.supplier_payments TO authenticated;
GRANT ALL ON TABLE public.supplier_payments TO service_role;


--
-- Name: TABLE supplier_price_history; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.supplier_price_history TO anon;
GRANT ALL ON TABLE public.supplier_price_history TO authenticated;
GRANT ALL ON TABLE public.supplier_price_history TO service_role;


--
-- Name: TABLE supplier_prices; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.supplier_prices TO anon;
GRANT ALL ON TABLE public.supplier_prices TO authenticated;
GRANT ALL ON TABLE public.supplier_prices TO service_role;


--
-- Name: TABLE suppliers; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.suppliers TO anon;
GRANT ALL ON TABLE public.suppliers TO authenticated;
GRANT ALL ON TABLE public.suppliers TO service_role;


--
-- Name: TABLE system_settings; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.system_settings TO anon;
GRANT ALL ON TABLE public.system_settings TO authenticated;
GRANT ALL ON TABLE public.system_settings TO service_role;


--
-- Name: TABLE therapeutic_bom_exports; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.therapeutic_bom_exports TO service_role;


--
-- Name: TABLE therapeutic_delivery_requests; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.therapeutic_delivery_requests TO service_role;
GRANT SELECT ON TABLE public.therapeutic_delivery_requests TO authenticated;


--
-- Name: TABLE therapeutic_status_requests; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.therapeutic_status_requests TO service_role;
GRANT SELECT ON TABLE public.therapeutic_status_requests TO authenticated;


--
-- Name: TABLE user_roles; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.user_roles TO anon;
GRANT ALL ON TABLE public.user_roles TO authenticated;
GRANT ALL ON TABLE public.user_roles TO service_role;


--
-- Name: TABLE users; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.users TO anon;
GRANT ALL ON TABLE public.users TO authenticated;
GRANT ALL ON TABLE public.users TO service_role;


--
-- Name: TABLE view_expiry_alerts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.view_expiry_alerts TO anon;
GRANT ALL ON TABLE public.view_expiry_alerts TO authenticated;
GRANT ALL ON TABLE public.view_expiry_alerts TO service_role;


--
-- Name: TABLE warehouse_catalog; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.warehouse_catalog TO service_role;
GRANT SELECT ON TABLE public.warehouse_catalog TO authenticated;


--
-- Name: TABLE messages; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE realtime.messages TO postgres;
GRANT SELECT,INSERT ON TABLE realtime.messages TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE realtime.messages TO dashboard_user;
GRANT SELECT,INSERT,UPDATE ON TABLE realtime.messages TO anon;
GRANT SELECT,INSERT,UPDATE ON TABLE realtime.messages TO authenticated;
GRANT SELECT,INSERT,UPDATE ON TABLE realtime.messages TO service_role;


--
-- Name: TABLE messages_2026_11_07; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE realtime.messages_2026_11_07 TO postgres;
GRANT SELECT,INSERT ON TABLE realtime.messages_2026_11_07 TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE realtime.messages_2026_11_07 TO dashboard_user;


--
-- Name: TABLE messages_2026_11_08; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE realtime.messages_2026_11_08 TO postgres;
GRANT SELECT,INSERT ON TABLE realtime.messages_2026_11_08 TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE realtime.messages_2026_11_08 TO dashboard_user;


--
-- Name: TABLE messages_2026_11_09; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE realtime.messages_2026_11_09 TO postgres;
GRANT SELECT,INSERT ON TABLE realtime.messages_2026_11_09 TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE realtime.messages_2026_11_09 TO dashboard_user;


--
-- Name: TABLE messages_2026_11_10; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE realtime.messages_2026_11_10 TO postgres;
GRANT SELECT,INSERT ON TABLE realtime.messages_2026_11_10 TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE realtime.messages_2026_11_10 TO dashboard_user;


--
-- Name: TABLE messages_2026_11_11; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE realtime.messages_2026_11_11 TO postgres;
GRANT SELECT,INSERT ON TABLE realtime.messages_2026_11_11 TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE realtime.messages_2026_11_11 TO dashboard_user;


--
-- Name: TABLE messages_2026_11_12; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE realtime.messages_2026_11_12 TO postgres;
GRANT SELECT,INSERT ON TABLE realtime.messages_2026_11_12 TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE realtime.messages_2026_11_12 TO dashboard_user;


--
-- Name: TABLE messages_2026_11_13; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLE realtime.messages_2026_11_13 TO postgres;
GRANT SELECT,INSERT ON TABLE realtime.messages_2026_11_13 TO postgres WITH GRANT OPTION;
GRANT ALL ON TABLE realtime.messages_2026_11_13 TO dashboard_user;


--
-- Name: TABLE subscription; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON TABLE realtime.subscription TO postgres;
GRANT ALL ON TABLE realtime.subscription TO dashboard_user;
GRANT SELECT ON TABLE realtime.subscription TO anon;
GRANT SELECT ON TABLE realtime.subscription TO authenticated;
GRANT SELECT ON TABLE realtime.subscription TO service_role;


--
-- Name: SEQUENCE subscription_id_seq; Type: ACL; Schema: realtime; Owner: supabase_realtime_admin
--

GRANT ALL ON SEQUENCE realtime.subscription_id_seq TO postgres;
GRANT ALL ON SEQUENCE realtime.subscription_id_seq TO dashboard_user;
GRANT USAGE ON SEQUENCE realtime.subscription_id_seq TO anon;
GRANT USAGE ON SEQUENCE realtime.subscription_id_seq TO authenticated;
GRANT USAGE ON SEQUENCE realtime.subscription_id_seq TO service_role;


--
-- Name: TABLE bucket_lifecycle_states; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

GRANT ALL ON TABLE storage.bucket_lifecycle_states TO postgres;
GRANT ALL ON TABLE storage.bucket_lifecycle_states TO service_role;


--
-- Name: TABLE buckets; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

REVOKE ALL ON TABLE storage.buckets FROM supabase_storage_admin;
GRANT ALL ON TABLE storage.buckets TO supabase_storage_admin WITH GRANT OPTION;
GRANT ALL ON TABLE storage.buckets TO service_role;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE storage.buckets TO authenticated;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE storage.buckets TO anon;
GRANT ALL ON TABLE storage.buckets TO postgres WITH GRANT OPTION;


--
-- Name: TABLE buckets_analytics; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

GRANT ALL ON TABLE storage.buckets_analytics TO service_role;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE storage.buckets_analytics TO authenticated;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE storage.buckets_analytics TO anon;


--
-- Name: TABLE buckets_vectors; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

GRANT SELECT ON TABLE storage.buckets_vectors TO service_role;
GRANT SELECT ON TABLE storage.buckets_vectors TO anon;
GRANT SELECT ON TABLE storage.buckets_vectors TO authenticated;


--
-- Name: TABLE lifecycle_abandoned_artifacts; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

GRANT ALL ON TABLE storage.lifecycle_abandoned_artifacts TO postgres;
GRANT ALL ON TABLE storage.lifecycle_abandoned_artifacts TO service_role;


--
-- Name: TABLE objects; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

REVOKE ALL ON TABLE storage.objects FROM supabase_storage_admin;
GRANT ALL ON TABLE storage.objects TO supabase_storage_admin WITH GRANT OPTION;
GRANT ALL ON TABLE storage.objects TO service_role;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE storage.objects TO authenticated;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE storage.objects TO anon;
GRANT ALL ON TABLE storage.objects TO postgres WITH GRANT OPTION;


--
-- Name: TABLE s3_multipart_uploads; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

GRANT ALL ON TABLE storage.s3_multipart_uploads TO service_role;
GRANT SELECT ON TABLE storage.s3_multipart_uploads TO authenticated;
GRANT SELECT ON TABLE storage.s3_multipart_uploads TO anon;


--
-- Name: TABLE s3_multipart_uploads_parts; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

GRANT ALL ON TABLE storage.s3_multipart_uploads_parts TO service_role;
GRANT SELECT ON TABLE storage.s3_multipart_uploads_parts TO authenticated;
GRANT SELECT ON TABLE storage.s3_multipart_uploads_parts TO anon;


--
-- Name: TABLE vector_indexes; Type: ACL; Schema: storage; Owner: supabase_storage_admin
--

GRANT SELECT ON TABLE storage.vector_indexes TO service_role;
GRANT SELECT ON TABLE storage.vector_indexes TO anon;
GRANT SELECT ON TABLE storage.vector_indexes TO authenticated;


--
-- Name: TABLE secrets; Type: ACL; Schema: vault; Owner: supabase_admin
--

GRANT SELECT,REFERENCES,DELETE,TRUNCATE ON TABLE vault.secrets TO postgres WITH GRANT OPTION;
GRANT SELECT,DELETE ON TABLE vault.secrets TO service_role;


--
-- Name: TABLE decrypted_secrets; Type: ACL; Schema: vault; Owner: supabase_admin
--

GRANT SELECT,REFERENCES,DELETE,TRUNCATE ON TABLE vault.decrypted_secrets TO postgres WITH GRANT OPTION;
GRANT SELECT,DELETE ON TABLE vault.decrypted_secrets TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: auth; Owner: supabase_auth_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON SEQUENCES TO dashboard_user;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: auth; Owner: supabase_auth_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON FUNCTIONS TO dashboard_user;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: auth; Owner: supabase_auth_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_auth_admin IN SCHEMA auth GRANT ALL ON TABLES TO dashboard_user;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: extensions; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA extensions GRANT ALL ON SEQUENCES TO postgres WITH GRANT OPTION;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: extensions; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA extensions GRANT ALL ON FUNCTIONS TO postgres WITH GRANT OPTION;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: extensions; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA extensions GRANT ALL ON TABLES TO postgres WITH GRANT OPTION;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: graphql; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: graphql; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: graphql; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: graphql_public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: graphql_public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: graphql_public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA graphql_public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: realtime; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA realtime GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA realtime GRANT ALL ON SEQUENCES TO dashboard_user;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: realtime; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA realtime GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA realtime GRANT ALL ON FUNCTIONS TO dashboard_user;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: realtime; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA realtime GRANT REFERENCES,DELETE,TRIGGER,TRUNCATE,MAINTAIN,UPDATE ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA realtime GRANT SELECT,INSERT ON TABLES TO postgres WITH GRANT OPTION;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA realtime GRANT ALL ON TABLES TO dashboard_user;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: storage; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: storage; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: storage; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA storage GRANT ALL ON TABLES TO service_role;


--
-- Name: issue_graphql_placeholder; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER issue_graphql_placeholder ON sql_drop
         WHEN TAG IN ('DROP EXTENSION')
   EXECUTE FUNCTION extensions.set_graphql_placeholder();


ALTER EVENT TRIGGER issue_graphql_placeholder OWNER TO supabase_admin;

--
-- Name: issue_pg_cron_access; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER issue_pg_cron_access ON ddl_command_end
         WHEN TAG IN ('CREATE EXTENSION')
   EXECUTE FUNCTION extensions.grant_pg_cron_access();


ALTER EVENT TRIGGER issue_pg_cron_access OWNER TO supabase_admin;

--
-- Name: issue_pg_graphql_access; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER issue_pg_graphql_access ON ddl_command_end
         WHEN TAG IN ('CREATE EXTENSION')
   EXECUTE FUNCTION extensions.grant_pg_graphql_access();


ALTER EVENT TRIGGER issue_pg_graphql_access OWNER TO supabase_admin;

--
-- Name: issue_pg_net_access; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER issue_pg_net_access ON ddl_command_end
         WHEN TAG IN ('CREATE EXTENSION')
   EXECUTE FUNCTION extensions.grant_pg_net_access();


ALTER EVENT TRIGGER issue_pg_net_access OWNER TO supabase_admin;

--
-- Name: pgrst_ddl_watch; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER pgrst_ddl_watch ON ddl_command_end
   EXECUTE FUNCTION extensions.pgrst_ddl_watch();


ALTER EVENT TRIGGER pgrst_ddl_watch OWNER TO supabase_admin;

--
-- Name: pgrst_drop_watch; Type: EVENT TRIGGER; Schema: -; Owner: supabase_admin
--

CREATE EVENT TRIGGER pgrst_drop_watch ON sql_drop
   EXECUTE FUNCTION extensions.pgrst_drop_watch();


ALTER EVENT TRIGGER pgrst_drop_watch OWNER TO supabase_admin;

--
-- PostgreSQL database dump complete
--

\unrestrict d7Mew92nlebabSe9Dt6b0mRAK7YfepKBQtK9oK5oPZUjXiIA5nfJpARMSyJlnrJ

