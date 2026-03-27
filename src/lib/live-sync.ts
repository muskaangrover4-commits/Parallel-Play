"use client";

import { addDays } from "date-fns";
import type { RealtimeChannel, SupabaseClient, User } from "@supabase/supabase-js";

import {
  buildOnboardingCustomPromptWindow,
  buildVerdictLabel,
  createCustomPromptDefinition,
  createEmptyState,
  createProfile,
  ensureDayExists,
  generateDailyPromptSet,
  getPromptDefinition,
  getTodayDayKey,
} from "@/lib/engine";
import { getPublicStorageUrl, getStorageBucket } from "@/lib/supabase";
import type {
  AppState,
  CoupleProfile,
  CustomPromptDefinition,
  OnboardingInput,
  PersonaId,
  PromptCategory,
  PromptInstance,
  PromptResponse,
  StoredMediaMeta,
  SubmitResponseInput,
} from "@/lib/types";

export interface LiveMember {
  coupleId: string;
  personaId: PersonaId;
}

export interface LiveSnapshot {
  state: AppState;
  profile: CoupleProfile | null;
  inviteCode: string | null;
  partnerJoined: boolean;
  member: LiveMember | null;
}

interface CoupleRow {
  id: string;
  invite_code: string;
  self_name: string;
  partner_name: string;
  self_timezone: string;
  partner_timezone: string;
  started_at_day_key: string;
  vibe: CoupleProfile["vibe"];
  theme: CoupleProfile["theme"];
  notification_start_hour: number;
  notification_end_hour: number;
  created_at: string;
}

interface CoupleMemberRow {
  couple_id: string;
  persona_id: PersonaId;
  user_id: string;
  created_at: string;
}

interface DailyPromptSetRow {
  couple_id: string;
  day_key: string;
  prompt_instance_ids: string[];
  created_at: string;
}

interface PromptInstanceRow {
  id: string;
  couple_id: string;
  day_key: string;
  slot: 1 | 2 | 3;
  prompt_id: string;
  created_at: string;
  verdict_label: string | null;
  reactions: Partial<Record<PersonaId, string>> | null;
}

interface ResponseRow {
  instance_id: string;
  couple_id: string;
  persona_id: PersonaId;
  response_type: PromptResponse["responseType"];
  text: string | null;
  media_id: string | null;
  media_kind: StoredMediaMeta["kind"] | null;
  media_name: string | null;
  media_mime_type: string | null;
  media_size: number | null;
  media_path: string | null;
  media_public_url: string | null;
  duration_sec: number | null;
  created_at: string;
}

interface CustomPromptRow {
  id: string;
  couple_id: string;
  text: string;
  category: PromptCategory;
  bucket: CustomPromptDefinition["bucket"];
  suggested_response_type: CustomPromptDefinition["suggestedResponseType"];
  text_guidance: string | null;
  source: CustomPromptDefinition["source"];
  created_by: PersonaId;
  created_at: string;
  available_from_day_key: string;
  expires_after_day_key: string | null;
}

function maybeThrow(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message);
  }
}

export async function ensureAnonymousSession(client: SupabaseClient) {
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  maybeThrow(sessionError);

  if (sessionData.session?.user) {
    return sessionData.session.user;
  }

  const { data, error } = await client.auth.signInAnonymously();
  maybeThrow(error);
  if (!data.user) {
    throw new Error("Could not create an anonymous Supabase session.");
  }

  return data.user;
}

function randomSegment(length: number) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join(
    "",
  );
}

export function generateInviteCode() {
  return `${randomSegment(3)}-${randomSegment(3)}`;
}

function toMediaMeta(row: ResponseRow): StoredMediaMeta | undefined {
  if (!row.media_id || !row.media_kind || !row.media_name || !row.media_mime_type || !row.media_size) {
    return undefined;
  }

  return {
    id: row.media_id,
    kind: row.media_kind,
    name: row.media_name,
    mimeType: row.media_mime_type,
    size: row.media_size,
    createdAt: row.created_at,
    durationSec: row.duration_sec ?? undefined,
    storagePath: row.media_path ?? undefined,
    publicUrl: row.media_public_url ?? undefined,
  };
}

function toResponse(row: ResponseRow): PromptResponse {
  return {
    personaId: row.persona_id,
    responseType: row.response_type,
    text: row.text ?? undefined,
    media: toMediaMeta(row),
    createdAt: row.created_at,
  };
}

function buildProfile(couple: CoupleRow, member: CoupleMemberRow): CoupleProfile {
  return {
    selfName: couple.self_name,
    partnerName: couple.partner_name,
    selfTimezone: couple.self_timezone,
    partnerTimezone: couple.partner_timezone,
    startedAtDayKey: couple.started_at_day_key,
    vibe: couple.vibe,
    theme: couple.theme,
    notificationWindow: {
      startHour: couple.notification_start_hour,
      endHour: couple.notification_end_hour,
    },
    activePersonaId: member.persona_id,
  };
}

function buildStateFromRows(
  couple: CoupleRow,
  member: CoupleMemberRow,
  dailySets: DailyPromptSetRow[],
  promptInstances: PromptInstanceRow[],
  responseRows: ResponseRow[],
  customPromptRows: CustomPromptRow[],
): LiveSnapshot {
  const profile = buildProfile(couple, member);
  const state = createEmptyState(profile);

  state.dailySets = Object.fromEntries(
    dailySets.map((item) => [
      item.day_key,
      {
        dayKey: item.day_key,
        promptInstanceIds: item.prompt_instance_ids,
        createdAt: item.created_at,
      },
    ]),
  );

  state.promptInstances = Object.fromEntries(
    promptInstances.map((item) => [
      item.id,
      {
        id: item.id,
        dayKey: item.day_key,
        slot: item.slot,
        promptId: item.prompt_id,
        createdAt: item.created_at,
        verdictLabel: item.verdict_label,
        reactions: item.reactions ?? {},
      } satisfies PromptInstance,
    ]),
  );

  state.responses = responseRows.reduce<AppState["responses"]>((accumulator, item) => {
    accumulator[item.instance_id] = {
      ...(accumulator[item.instance_id] ?? {}),
      [item.persona_id]: toResponse(item),
    };
    return accumulator;
  }, {});

  state.customPrompts = Object.fromEntries(
    customPromptRows.map((item) => [
      item.id,
      {
        id: item.id,
        text: item.text,
        category: item.category,
        bucket: item.bucket,
        suggestedResponseType: item.suggested_response_type,
        textGuidance: item.text_guidance ?? undefined,
        source: item.source,
        createdBy: item.created_by,
        createdAt: item.created_at,
        availableFromDayKey: item.available_from_day_key,
        expiresAfterDayKey: item.expires_after_day_key ?? undefined,
      } satisfies CustomPromptDefinition,
    ]),
  );

  return {
    state,
    profile,
    inviteCode: couple.invite_code,
    partnerJoined: false,
    member: {
      coupleId: member.couple_id,
      personaId: member.persona_id,
    },
  };
}

async function fetchMember(client: SupabaseClient, user: User) {
  const { data, error } = await client
    .from("couple_members")
    .select("couple_id, persona_id, user_id, created_at")
    .eq("user_id", user.id)
    .maybeSingle<CoupleMemberRow>();

  maybeThrow(error);
  return data;
}

async function ensureDailyRows(
  client: SupabaseClient,
  couple: CoupleRow,
  state: Pick<AppState, "customPrompts" | "promptInstances">,
) {
  const dayKey = getTodayDayKey();
  const { data: existingSet, error: setLookupError } = await client
    .from("daily_prompt_sets")
    .select("day_key")
    .eq("couple_id", couple.id)
    .eq("day_key", dayKey)
    .maybeSingle<{ day_key: string }>();

  maybeThrow(setLookupError);

  if (existingSet?.day_key) {
    return;
  }

  const { dailySet, instances } = generateDailyPromptSet(dayKey, couple.vibe, state);

  const { error: setError } = await client.from("daily_prompt_sets").upsert(
    {
      couple_id: couple.id,
      day_key: dailySet.dayKey,
      prompt_instance_ids: dailySet.promptInstanceIds,
      created_at: dailySet.createdAt,
    },
    { onConflict: "couple_id,day_key" },
  );
  maybeThrow(setError);

  const rows = instances.map((instance) => ({
    id: instance.id,
    couple_id: couple.id,
    day_key: instance.dayKey,
    slot: instance.slot,
    prompt_id: instance.promptId,
    created_at: instance.createdAt,
    verdict_label: instance.verdictLabel,
    reactions: instance.reactions,
  }));

  const { error: instanceError } = await client
    .from("prompt_instances")
    .upsert(rows, { onConflict: "id" });

  maybeThrow(instanceError);
}

export async function fetchLiveSnapshot(client: SupabaseClient, user: User) {
  const member = await fetchMember(client, user);

  if (!member) {
    return {
      state: createEmptyState(),
      profile: null,
      inviteCode: null,
      partnerJoined: false,
      member: null,
    } satisfies LiveSnapshot;
  }

  const { data: couple, error: coupleError } = await client
    .from("couples")
    .select(
      "id, invite_code, self_name, partner_name, self_timezone, partner_timezone, started_at_day_key, vibe, theme, notification_start_hour, notification_end_hour, created_at",
    )
    .eq("id", member.couple_id)
    .single<CoupleRow>();
  maybeThrow(coupleError);
  if (!couple) {
    throw new Error("The live couple record is missing.");
  }

  const { data: customPromptRows, error: promptError } = await client
    .from("custom_prompts")
    .select(
      "id, couple_id, text, category, bucket, suggested_response_type, text_guidance, source, created_by, created_at, available_from_day_key, expires_after_day_key",
    )
    .eq("couple_id", member.couple_id)
    .order("created_at", { ascending: true })
    .returns<CustomPromptRow[]>();
  maybeThrow(promptError);

  const customPromptState = {
    customPrompts: Object.fromEntries(
      (customPromptRows ?? []).map((item) => [
        item.id,
        {
          id: item.id,
          text: item.text,
          category: item.category,
          bucket: item.bucket,
          suggestedResponseType: item.suggested_response_type,
          textGuidance: item.text_guidance ?? undefined,
          source: item.source,
          createdBy: item.created_by,
          createdAt: item.created_at,
          availableFromDayKey: item.available_from_day_key,
          expiresAfterDayKey: item.expires_after_day_key ?? undefined,
        } satisfies CustomPromptDefinition,
      ]),
    ),
    promptInstances: {},
  };

  await ensureDailyRows(client, couple, customPromptState);

  const [
    dailySetsResponse,
    promptInstancesResponse,
    responsesResponse,
    membersResponse,
  ] = await Promise.all([
    client
      .from("daily_prompt_sets")
      .select("couple_id, day_key, prompt_instance_ids, created_at")
      .eq("couple_id", member.couple_id)
      .order("day_key", { ascending: true })
      .returns<DailyPromptSetRow[]>(),
    client
      .from("prompt_instances")
      .select("id, couple_id, day_key, slot, prompt_id, created_at, verdict_label, reactions")
      .eq("couple_id", member.couple_id)
      .order("day_key", { ascending: true })
      .order("slot", { ascending: true })
      .returns<PromptInstanceRow[]>(),
    client
      .from("responses")
      .select(
        "instance_id, couple_id, persona_id, response_type, text, media_id, media_kind, media_name, media_mime_type, media_size, media_path, media_public_url, duration_sec, created_at",
      )
      .eq("couple_id", member.couple_id)
      .order("created_at", { ascending: true })
      .returns<ResponseRow[]>(),
    client
      .from("couple_members")
      .select("couple_id, persona_id, user_id, created_at")
      .eq("couple_id", member.couple_id)
      .returns<CoupleMemberRow[]>(),
  ]);

  maybeThrow(dailySetsResponse.error);
  maybeThrow(promptInstancesResponse.error);
  maybeThrow(responsesResponse.error);
  maybeThrow(membersResponse.error);

  const snapshot = buildStateFromRows(
    couple,
    member,
    dailySetsResponse.data ?? [],
    promptInstancesResponse.data ?? [],
    responsesResponse.data ?? [],
    customPromptRows ?? [],
  );

  snapshot.partnerJoined = (membersResponse.data ?? []).some(
    (item) => item.persona_id !== member.persona_id,
  );

  snapshot.state = ensureDayExists(snapshot.state, getTodayDayKey());

  return snapshot;
}

async function findOpenInvite(client: SupabaseClient, inviteCode: string) {
  const normalizedCode = inviteCode.trim().toUpperCase();

  const { data, error } = await client.rpc("find_couple_by_invite", {
    p_invite_code: normalizedCode,
  });

  maybeThrow(error);
  const row = Array.isArray(data) ? data[0] : data;
  return (row ?? null) as CoupleRow | null;
}

export async function createLiveCouple(
  client: SupabaseClient,
  user: User,
  input: OnboardingInput,
) {
  const inviteCode = generateInviteCode();
  const startDayKey = getTodayDayKey();
  const coupleProfile = createProfile({
    selfName: input.selfName,
    partnerName: input.partnerName,
    selfTimezone: input.selfTimezone,
    partnerTimezone: input.partnerTimezone,
    vibe: input.vibe,
    theme: input.theme,
    startedAtDayKey: startDayKey,
  });

  const { data: couple, error: coupleError } = await client
    .from("couples")
    .insert({
      invite_code: inviteCode,
      self_name: coupleProfile.selfName,
      partner_name: coupleProfile.partnerName,
      self_timezone: coupleProfile.selfTimezone,
      partner_timezone: coupleProfile.partnerTimezone,
      started_at_day_key: coupleProfile.startedAtDayKey,
      vibe: coupleProfile.vibe,
      theme: coupleProfile.theme,
      notification_start_hour: coupleProfile.notificationWindow.startHour,
      notification_end_hour: coupleProfile.notificationWindow.endHour,
      created_by: user.id,
    })
    .select(
      "id, invite_code, self_name, partner_name, self_timezone, partner_timezone, started_at_day_key, vibe, theme, notification_start_hour, notification_end_hour, created_at",
    )
    .single<CoupleRow>();

  maybeThrow(coupleError);
  if (!couple) {
    throw new Error("Could not create the live couple.");
  }

  const { error: memberError } = await client.from("couple_members").insert({
    couple_id: couple.id,
    user_id: user.id,
    persona_id: "self",
  });
  maybeThrow(memberError);

  const onboardingWindow = buildOnboardingCustomPromptWindow(startDayKey);
  const customPrompts = (input.onboardingCustomPrompts ?? [])
    .filter((item) => item.text.trim().length > 0)
    .map((item) =>
      createCustomPromptDefinition({
        text: item.text,
        category: item.category,
        createdBy: item.createdBy,
        source: "onboarding",
        availableFromDayKey: onboardingWindow.availableFromDayKey,
        expiresAfterDayKey: onboardingWindow.expiresAfterDayKey,
      }),
    );

  if (customPrompts.length) {
    const { error: customPromptError } = await client.from("custom_prompts").insert(
      customPrompts.map((prompt) => ({
        id: prompt.id,
        couple_id: couple.id,
        text: prompt.text,
        category: prompt.category,
        bucket: prompt.bucket,
        suggested_response_type: prompt.suggestedResponseType,
        text_guidance: prompt.textGuidance ?? null,
        source: prompt.source,
        created_by: prompt.createdBy,
        created_at: prompt.createdAt,
        available_from_day_key: prompt.availableFromDayKey,
        expires_after_day_key: prompt.expiresAfterDayKey ?? null,
      })),
    );
    maybeThrow(customPromptError);
  }

  await ensureDailyRows(client, couple, {
    customPrompts: Object.fromEntries(customPrompts.map((item) => [item.id, item])),
    promptInstances: {},
  });
}

export async function joinLiveCouple(
  client: SupabaseClient,
  user: User,
  input: OnboardingInput,
) {
  const inviteCode = input.inviteCode?.trim().toUpperCase();

  if (!inviteCode) {
    throw new Error("Enter an invite code to join your person.");
  }

  const couple = await findOpenInvite(client, inviteCode);
  if (!couple) {
    throw new Error("That invite code did not land anywhere. Double-check it.");
  }

  const { data: existingMembers, error: existingMembersError } = await client
    .from("couple_members")
    .select("couple_id, persona_id, user_id, created_at")
    .eq("couple_id", couple.id)
    .returns<CoupleMemberRow[]>();
  maybeThrow(existingMembersError);

  const takenPersonaIds = new Set((existingMembers ?? []).map((item) => item.persona_id));

  if (takenPersonaIds.has("partner")) {
    throw new Error("This couple is already full. Tiny private universe at capacity.");
  }

  if (!takenPersonaIds.has("self")) {
    throw new Error("The invite exists, but the original setup is incomplete.");
  }

  const { error: memberError } = await client.from("couple_members").insert({
    couple_id: couple.id,
    user_id: user.id,
    persona_id: "partner",
  });
  maybeThrow(memberError);

  const { error: coupleUpdateError } = await client
    .from("couples")
    .update({
      partner_name: input.selfName.trim() || couple.partner_name,
      partner_timezone: input.selfTimezone || couple.partner_timezone,
    })
    .eq("id", couple.id);
  maybeThrow(coupleUpdateError);

  const tomorrow = getTodayDayKey(addDays(new Date(), 1));
  const customPrompts = (input.onboardingCustomPrompts ?? [])
    .filter((item) => item.text.trim().length > 0)
    .map((item) =>
      createCustomPromptDefinition({
        text: item.text,
        category: item.category,
        createdBy: "partner",
        source: "suggestion",
        availableFromDayKey: tomorrow,
      }),
    );

  if (customPrompts.length) {
    const { error: customPromptError } = await client.from("custom_prompts").insert(
      customPrompts.map((prompt) => ({
        id: prompt.id,
        couple_id: couple.id,
        text: prompt.text,
        category: prompt.category,
        bucket: prompt.bucket,
        suggested_response_type: prompt.suggestedResponseType,
        text_guidance: prompt.textGuidance ?? null,
        source: prompt.source,
        created_by: prompt.createdBy,
        created_at: prompt.createdAt,
        available_from_day_key: prompt.availableFromDayKey,
        expires_after_day_key: prompt.expiresAfterDayKey ?? null,
      })),
    );
    maybeThrow(customPromptError);
  }
}

export async function updateLiveSettings(
  client: SupabaseClient,
  coupleId: string,
  input: Partial<CoupleProfile>,
) {
  const updatePayload: Record<string, number | string> = {};

  if (input.selfTimezone) {
    updatePayload.self_timezone = input.selfTimezone;
  }
  if (input.partnerTimezone) {
    updatePayload.partner_timezone = input.partnerTimezone;
  }
  if (input.vibe) {
    updatePayload.vibe = input.vibe;
  }
  if (input.theme) {
    updatePayload.theme = input.theme;
  }
  if (input.selfName) {
    updatePayload.self_name = input.selfName;
  }
  if (input.partnerName) {
    updatePayload.partner_name = input.partnerName;
  }
  if (input.notificationWindow) {
    updatePayload.notification_start_hour = input.notificationWindow.startHour;
    updatePayload.notification_end_hour = input.notificationWindow.endHour;
  }

  if (!Object.keys(updatePayload).length) {
    return;
  }

  const { error } = await client.from("couples").update(updatePayload).eq("id", coupleId);
  maybeThrow(error);
}

export async function addLiveCustomPrompt(
  client: SupabaseClient,
  coupleId: string,
  personaId: PersonaId,
  input: {
    text: string;
    category: PromptCategory;
    source: CustomPromptDefinition["source"];
  },
) {
  const tomorrow = getTodayDayKey(addDays(new Date(), 1));
  const prompt = createCustomPromptDefinition({
    text: input.text,
    category: input.category,
    createdBy: personaId,
    source: input.source,
    availableFromDayKey: tomorrow,
  });

  const { error } = await client.from("custom_prompts").insert({
    id: prompt.id,
    couple_id: coupleId,
    text: prompt.text,
    category: prompt.category,
    bucket: prompt.bucket,
    suggested_response_type: prompt.suggestedResponseType,
    text_guidance: prompt.textGuidance ?? null,
    source: prompt.source,
    created_by: prompt.createdBy,
    created_at: prompt.createdAt,
    available_from_day_key: prompt.availableFromDayKey,
    expires_after_day_key: prompt.expiresAfterDayKey ?? null,
  });
  maybeThrow(error);
}

export async function removeLiveCustomPrompt(
  client: SupabaseClient,
  coupleId: string,
  promptId: string,
) {
  const { error } = await client
    .from("custom_prompts")
    .delete()
    .eq("couple_id", coupleId)
    .eq("id", promptId);
  maybeThrow(error);
}

async function uploadMedia(
  client: SupabaseClient,
  coupleId: string,
  instanceId: string,
  personaId: PersonaId,
  input: SubmitResponseInput,
) {
  if (input.responseType === "text") {
    return undefined;
  }

  const blob = input.responseType === "photo" ? input.file : input.audioBlob;
  if (!blob) {
    return undefined;
  }

  const kind = input.responseType;
  const storageId = crypto.randomUUID();
  const extension =
    (blob.type.split("/")[1] || (kind === "photo" ? "jpg" : "webm")).replace(/[^a-z0-9]/gi, "");
  const path = `${coupleId}/${instanceId}/${personaId}/${storageId}.${extension}`;

  const { error } = await client.storage
    .from(getStorageBucket(kind))
    .upload(path, blob, {
      contentType: blob.type || undefined,
      cacheControl: "3600",
      upsert: true,
    });
  maybeThrow(error);

  return {
    id: storageId,
    kind,
    name:
      kind === "photo"
        ? input.file?.name || "parallel-play-photo"
        : "voice-note.webm",
    mimeType: blob.type || (kind === "photo" ? "image/jpeg" : "audio/webm"),
    size: blob.size,
    createdAt: new Date().toISOString(),
    durationSec: kind === "voice" ? input.durationSec : undefined,
    storagePath: path,
    publicUrl: getPublicStorageUrl(client, kind, path),
  } satisfies StoredMediaMeta;
}

export async function submitLiveResponse(
  client: SupabaseClient,
  coupleId: string,
  personaId: PersonaId,
  state: AppState,
  instanceId: string,
  input: SubmitResponseInput,
) {
  const instance = state.promptInstances[instanceId];
  if (!instance) {
    throw new Error("That prompt no longer exists.");
  }

  const media = await uploadMedia(client, coupleId, instanceId, personaId, input);
  const createdAt = new Date().toISOString();

  const { error: responseError } = await client.from("responses").upsert(
    {
      couple_id: coupleId,
      instance_id: instanceId,
      persona_id: personaId,
      response_type: input.responseType,
      text: input.text?.trim() || null,
      media_id: media?.id ?? null,
      media_kind: media?.kind ?? null,
      media_name: media?.name ?? null,
      media_mime_type: media?.mimeType ?? null,
      media_size: media?.size ?? null,
      media_path: media?.storagePath ?? null,
      media_public_url: media?.publicUrl ?? null,
      duration_sec: media?.durationSec ?? null,
      created_at: createdAt,
    },
    { onConflict: "instance_id,persona_id" },
  );
  maybeThrow(responseError);

  const nextResponses = {
    ...(state.responses[instanceId] ?? {}),
    [personaId]: {
      personaId,
      responseType: input.responseType,
      text: input.text?.trim() || undefined,
      media,
      createdAt,
    } satisfies PromptResponse,
  };
  const selfResponse = nextResponses.self;
  const partnerResponse = nextResponses.partner;

  if (selfResponse && partnerResponse) {
    const prompt = getPromptDefinition(state, instance.promptId);
    const verdictLabel = buildVerdictLabel(instance, selfResponse, partnerResponse, prompt);

    const { error: verdictError } = await client
      .from("prompt_instances")
      .update({ verdict_label: verdictLabel })
      .eq("id", instanceId);
    maybeThrow(verdictError);
  }
}

export async function setLiveReaction(
  client: SupabaseClient,
  coupleId: string,
  instanceId: string,
  reactions: Partial<Record<PersonaId, string>>,
) {
  const { error } = await client
    .from("prompt_instances")
    .update({ reactions })
    .eq("couple_id", coupleId)
    .eq("id", instanceId);
  maybeThrow(error);
}

export async function signOutLive(client: SupabaseClient) {
  const { error } = await client.auth.signOut();
  maybeThrow(error);
}

export function buildRealtimeChannel(
  client: SupabaseClient,
  coupleId: string,
  onRefresh: () => void,
) {
  const channel = client.channel(`parallel-play-${coupleId}`);
  const refresh = () => onRefresh();

  channel.on(
    "postgres_changes",
    { event: "*", schema: "public", table: "couples", filter: `id=eq.${coupleId}` },
    refresh,
  );
  channel.on(
    "postgres_changes",
    { event: "*", schema: "public", table: "couple_members", filter: `couple_id=eq.${coupleId}` },
    refresh,
  );
  channel.on(
    "postgres_changes",
    { event: "*", schema: "public", table: "daily_prompt_sets", filter: `couple_id=eq.${coupleId}` },
    refresh,
  );
  channel.on(
    "postgres_changes",
    { event: "*", schema: "public", table: "prompt_instances", filter: `couple_id=eq.${coupleId}` },
    refresh,
  );
  channel.on(
    "postgres_changes",
    { event: "*", schema: "public", table: "responses", filter: `couple_id=eq.${coupleId}` },
    refresh,
  );
  channel.on(
    "postgres_changes",
    { event: "*", schema: "public", table: "custom_prompts", filter: `couple_id=eq.${coupleId}` },
    refresh,
  );

  channel.subscribe();

  return channel;
}

export async function removeRealtimeChannel(
  client: SupabaseClient,
  channel: RealtimeChannel | null,
) {
  if (!channel) {
    return;
  }

  await client.removeChannel(channel);
}
