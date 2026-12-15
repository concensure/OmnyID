// @locs-version: 2.0
import {
  apiFetch,
  fetchMessagesBySupertags,
  type AfpMessage,
} from "@/lib/api";
import { normalizeSupertagMessagesResponse } from "@/lib/api";
import {
  buildWeddingPersistedWorkspaceState,
  type WeddingPersistedWorkspaceState,
} from "@/lib/weddingPersistedWorkspaceState";
import {
  buildWeddingWorkspaceRefreshPaginationState,
  WEDDING_WORKSPACE_REFRESH_PAGE_SIZE,
  type WeddingWorkspaceRefreshPaginationState,
} from "@/lib/weddingWorkspaceRefreshPaginationState";
import { fetchWeddingBudgetProjectionMessages } from "@/lib/weddingBudgetProjectionApi";
import {
  fetchWeddingSeatingProjectionMessages,
  isWeddingSeatingProjection,
} from "@/lib/weddingSeatingProjectionApi";
import {
  planIdFrom,
  workspaceIdFrom,
} from "@/lib/weddingPersistedWorkspaceMessageState";

export type WeddingWorkspaceRefreshScope = {
  weddingPlanId: string;
  responseWorkspaceId: string;
  sourceResponseId: string | null;
};

export type WeddingWorkspaceRefreshState = WeddingWorkspaceRefreshScope & (
  | {
      status: "skipped";
      messages: AfpMessage[];
      persisted: WeddingPersistedWorkspaceState;
      messageCount: number;
      detail: string;
    }
  | {
      status: "loaded";
      messages: AfpMessage[];
      persisted: WeddingPersistedWorkspaceState;
      messageCount: number;
      pagination: WeddingWorkspaceRefreshPaginationState;
      detail: string;
    }
  | {
      status: "error";
      messages: AfpMessage[];
      persisted: WeddingPersistedWorkspaceState;
      messageCount: number;
      detail: string;
      error: unknown;
    }
);

export function weddingWorkspaceRefreshScopeMatches(
  left: Pick<WeddingWorkspaceRefreshScope, "weddingPlanId" | "responseWorkspaceId">,
  right: Pick<WeddingWorkspaceRefreshScope, "weddingPlanId" | "responseWorkspaceId">,
): boolean {
  return left.weddingPlanId === right.weddingPlanId
    && left.responseWorkspaceId === right.responseWorkspaceId;
}

/**
 * Wedding view projections must prove both dimensions of their scope.  A
 * browser can retain bootstrap data briefly while an account changes, and a
 * response-workspace identifier is the mandatory boundary. A newer message
 * must also agree with the active plan when it declares one; planless legacy
 * records are retained only for that exact workspace.
 */
export function weddingWorkspaceMessageMatchesScope(
  message: AfpMessage,
  scope: Pick<WeddingWorkspaceRefreshScope, "weddingPlanId" | "responseWorkspaceId">,
): boolean {
  if (workspaceIdFrom(message) !== scope.responseWorkspaceId) return false;
  const weddingPlanId = planIdFrom(message);
  return weddingPlanId === null || weddingPlanId === scope.weddingPlanId;
}

type LoadMessages = typeof fetchMessagesBySupertags;
type LoadBudgetMessages = typeof fetchWeddingBudgetProjectionMessages;
type LoadSeatingMessages = typeof fetchWeddingSeatingProjectionMessages;

const emptyBudgetMessages: LoadBudgetMessages = async () => ({
  tags: ["wedding_budget"], match: "all", count: 0, messages: [],
});
const emptySeatingMessages: LoadSeatingMessages = async () => ({
  tags: ["wedding_seating"], match: "all", count: 0, messages: [],
});

// The homeserver intentionally caps each tag query at 100 messages. Wedding
// projections, however, are not a newest-only feed: a guest profile and its
// RSVP record must remain together even after a busy plan passes one page.
const WEDDING_WORKSPACE_REFRESH_MAX_PAGES = 16;

function distinctMessages(messages: readonly AfpMessage[]): AfpMessage[] {
  const seen = new Set<string>();
  return messages.filter((message) => {
    if (!message.id || seen.has(message.id)) return false;
    seen.add(message.id);
    return true;
  });
}

function isBudgetProjectionMessage(message: AfpMessage): boolean {
  return message.supertags?.includes("wedding_budget") === true;
}

async function loadAllWeddingWorkspaceMessages(loadMessages: LoadMessages): Promise<{
  messages: AfpMessage[];
  responseLimit: number | undefined;
  responseOffset: number | undefined;
  hasMore: boolean;
  nextOffset: number | undefined;
}> {
  const tags = ["template:wedding_planning", "event:wedding"];
  const first = await loadMessages(tags, {
    match: "all",
    limit: WEDDING_WORKSPACE_REFRESH_PAGE_SIZE,
    offset: 0,
    expandHierarchy: true,
  });
  const messages = [...first.messages];
  let page = first;
  let offset = Math.max(0, page.offset ?? 0);
  let pageCount = 1;

  while (page.has_more && pageCount < WEDDING_WORKSPACE_REFRESH_MAX_PAGES) {
    const candidateOffset = page.next_offset ?? offset + Math.max(page.messages.length, WEDDING_WORKSPACE_REFRESH_PAGE_SIZE);
    if (candidateOffset <= offset) break;
    offset = candidateOffset;
    page = await loadMessages(tags, {
      match: "all",
      limit: WEDDING_WORKSPACE_REFRESH_PAGE_SIZE,
      offset,
      expandHierarchy: true,
    });
    messages.push(...page.messages);
    pageCount += 1;
  }

  return {
    messages,
    responseLimit: first.limit,
    responseOffset: first.offset,
    hasMore: Boolean(page.has_more),
    nextOffset: page.next_offset ?? undefined,
  };
}

export async function loadWeddingWorkspaceRefreshState(input: {
  signedIn: boolean;
  weddingPlanId: string;
  responseWorkspaceId: string;
  sourceResponseId?: string | null;
  fallbackMessages?: readonly AfpMessage[] | null;
  loadMessages?: LoadMessages;
  loadBudgetMessages?: LoadBudgetMessages;
  loadSeatingMessages?: LoadSeatingMessages;
  loadResponsibilities?: LoadSeatingMessages;
}): Promise<WeddingWorkspaceRefreshState> {
  const scope = {
    weddingPlanId: input.weddingPlanId,
    responseWorkspaceId: input.responseWorkspaceId,
  };
  const fallbackMessages = (input.fallbackMessages ?? [])
    .filter((message) => weddingWorkspaceMessageMatchesScope(message, scope));
  const fallbackPersisted = buildWeddingPersistedWorkspaceState({
    messages: fallbackMessages,
    weddingPlanId: input.weddingPlanId,
    responseWorkspaceId: input.responseWorkspaceId,
    sourceResponseId: input.sourceResponseId,
  });
  if (!input.signedIn) {
    return {
      weddingPlanId: input.weddingPlanId,
      responseWorkspaceId: input.responseWorkspaceId,
      sourceResponseId: input.sourceResponseId ?? null,
      status: "skipped",
      messages: fallbackMessages,
      persisted: fallbackPersisted,
      messageCount: fallbackPersisted.sourceMessageIds.length,
      detail: "Workspace refresh is unavailable in guest mode; showing bootstrap planning messages.",
    };
  }

  const loadMessages = input.loadMessages ?? fetchMessagesBySupertags;
  const loadBudgetMessages = input.loadBudgetMessages
    ?? (input.loadMessages ? emptyBudgetMessages : fetchWeddingBudgetProjectionMessages);
  const loadSeatingMessages = input.loadSeatingMessages
    ?? (input.loadMessages ? emptySeatingMessages : fetchWeddingSeatingProjectionMessages);
  const loadResponsibilities = input.loadResponsibilities ?? (input.loadMessages ? emptySeatingMessages : () => apiFetch<unknown>(
    `/wedding/partners/task-responsibilities?${new URLSearchParams({ wedding_plan_id: input.weddingPlanId, response_workspace_id: input.responseWorkspaceId })}`,
  ).then(normalizeSupertagMessagesResponse));
  try {
    const [result, budgetResult, seatingResult, responsibilities] = await Promise.all([
      loadAllWeddingWorkspaceMessages(loadMessages),
      loadBudgetMessages({
        weddingPlanId: input.weddingPlanId,
        responseWorkspaceId: input.responseWorkspaceId,
      }),
      loadSeatingMessages({
        weddingPlanId: input.weddingPlanId,
        responseWorkspaceId: input.responseWorkspaceId,
      }),
      loadResponsibilities(scope),
    ]);
    const messages = distinctMessages([
      ...result.messages.filter((message) => !isBudgetProjectionMessage(message) && !isWeddingSeatingProjection(message) && message.kind !== "wedding_helper_responsibility"),
      ...budgetResult.messages,
      ...seatingResult.messages,
      ...[...responsibilities.messages].sort((a, b) => (Date.parse(b.timestamp ?? "") || 0) - (Date.parse(a.timestamp ?? "") || 0)),
    ]).filter((message) => weddingWorkspaceMessageMatchesScope(message, scope));
    const persisted = buildWeddingPersistedWorkspaceState({
      messages,
      weddingPlanId: input.weddingPlanId,
      responseWorkspaceId: input.responseWorkspaceId,
      sourceResponseId: input.sourceResponseId,
    });
    const pagination = buildWeddingWorkspaceRefreshPaginationState({
      requestedLimit: WEDDING_WORKSPACE_REFRESH_PAGE_SIZE,
      responseLimit: result.responseLimit,
      responseOffset: result.responseOffset,
      loadedCount: messages.length,
      hasMore: result.hasMore || budgetResult.has_more || seatingResult.has_more || responsibilities.has_more,
      nextOffset: result.nextOffset,
    });
    return {
      weddingPlanId: input.weddingPlanId,
      responseWorkspaceId: input.responseWorkspaceId,
      sourceResponseId: input.sourceResponseId ?? null,
      status: "loaded",
      messages,
      persisted,
      messageCount: persisted.sourceMessageIds.length,
      pagination,
      detail: persisted.hasPersistedData
        ? `${pagination.summary} ${persisted.sourceMessageIds.length} saved planning message${persisted.sourceMessageIds.length === 1 ? "" : "s"} matched this wedding plan.`
        : "Refresh completed; no saved planning messages were found for this wedding plan yet.",
    };
  } catch (error) {
    return {
      weddingPlanId: input.weddingPlanId,
      responseWorkspaceId: input.responseWorkspaceId,
      sourceResponseId: input.sourceResponseId ?? null,
      status: "error",
      messages: fallbackMessages,
      persisted: fallbackPersisted,
      messageCount: fallbackPersisted.sourceMessageIds.length,
      detail: "Could not refresh saved wedding planning messages; showing starter planning messages.",
      error,
    };
  }
}

export async function loadWeddingWorkspaceRefreshStateWithRecovery(input: Parameters<typeof loadWeddingWorkspaceRefreshState>[0] & {
  retryDelaysMs?: readonly number[];
  wait?: (delayMs: number) => Promise<void>;
}): Promise<WeddingWorkspaceRefreshState> {
  const retryDelaysMs = input.retryDelaysMs ?? [150, 500];
  const wait = input.wait ?? ((delayMs: number) => new Promise<void>((resolve) => {
    globalThis.setTimeout(resolve, delayMs);
  }));
  let state = await loadWeddingWorkspaceRefreshState(input);
  for (const delayMs of retryDelaysMs) {
    if (state.status !== "error") return state;
    await wait(Math.max(0, delayMs));
    state = await loadWeddingWorkspaceRefreshState(input);
  }
  return state;
}
