import type { CastBrickClient } from "../client.js";
import type {
  CreateLiveResponse,
  LiveSession,
  LiveSessionListItem,
  LiveSessionListParams,
  LiveSessionResults,
  LiveWordModerationResponse,
  PagedResult,
  SaveLiveActivityRequest,
  SaveLiveSessionRequest,
} from "../types.js";

/**
 * Live interactions: polls, votes, word clouds, audience Q&A and quizzes.
 *
 * Participants answer on the web at `https://castbrick.co/e/{code}`; the
 * presenter screen is `https://castbrick.co/present/{presenterToken}`.
 * Requires an API key with full permission (SMS-only keys get 403).
 */
export class LiveResource {
  constructor(private readonly client: CastBrickClient) {}

  // ─── Sessions ──────────────────────────────────────────────────────────

  /** List live sessions (most recent first) */
  listSessions(params: LiveSessionListParams = {}): Promise<PagedResult<LiveSessionListItem>> {
    const query: Record<string, string | number> = {
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
    };
    if (params.search) query.search = params.search;
    return this.client.get<PagedResult<LiveSessionListItem>>("/live/sessions", query);
  }

  /** Create a session (status `Draft`). Returns `{ id }`. */
  createSession(data: SaveLiveSessionRequest): Promise<CreateLiveResponse> {
    return this.client.post<CreateLiveResponse>("/live/sessions", data);
  }

  /** Get a session with its activities, public code and presenter token */
  getSession(id: string): Promise<LiveSession> {
    return this.client.get<LiveSession>(`/live/sessions/${id}`);
  }

  /** Update a session's title and settings. Ended sessions cannot be changed. */
  updateSession(id: string, data: SaveLiveSessionRequest): Promise<void> {
    return this.client.put<void>(`/live/sessions/${id}`, data);
  }

  /** Delete a session with all its activities and responses */
  deleteSession(id: string): Promise<void> {
    return this.client.delete(`/live/sessions/${id}`);
  }

  /** Put the session live (sends the `LiveSessionStarted` webhook the first time) */
  startSession(id: string): Promise<void> {
    return this.client.post<void>(`/live/sessions/${id}/start`, {});
  }

  /** End the session: closes the open activity and sends the `LiveSessionEnded` webhook. Cannot be undone. */
  endSession(id: string): Promise<void> {
    return this.client.post<void>(`/live/sessions/${id}/end`, {});
  }

  /** Aggregated results of every activity (plus the quiz leaderboard, when there are quizzes) */
  getResults(id: string): Promise<LiveSessionResults> {
    return this.client.get<LiveSessionResults>(`/live/sessions/${id}/results`);
  }

  // ─── Activities ────────────────────────────────────────────────────────

  /** Add an activity (poll, vote, word cloud, Q&A or quiz) to a session. Returns `{ id }`. */
  createActivity(sessionId: string, data: SaveLiveActivityRequest): Promise<CreateLiveResponse> {
    return this.client.post<CreateLiveResponse>(`/live/sessions/${sessionId}/activities`, data);
  }

  /** Update an activity. Type and options cannot change once it has responses. Returns `{ id }`. */
  updateActivity(sessionId: string, activityId: string, data: SaveLiveActivityRequest): Promise<CreateLiveResponse> {
    return this.client.put<CreateLiveResponse>(`/live/sessions/${sessionId}/activities/${activityId}`, data);
  }

  /** Delete an activity and its responses */
  deleteActivity(activityId: string): Promise<void> {
    return this.client.delete(`/live/activities/${activityId}`);
  }

  /** Open an activity for answers. Closes the one that was open and puts the session live. */
  openActivity(activityId: string): Promise<void> {
    return this.client.post<void>(`/live/activities/${activityId}/open`, {});
  }

  /** Close an activity (sends the `LiveActivityClosed` webhook with its final results) */
  closeActivity(activityId: string): Promise<void> {
    return this.client.post<void>(`/live/activities/${activityId}/close`, {});
  }

  // ─── Moderation ────────────────────────────────────────────────────────

  /** Approve an audience question (or word) so it shows on the presenter screen */
  approveResponse(responseId: string): Promise<void> {
    return this.client.post<void>(`/live/responses/${responseId}/approve`, {});
  }

  /** Reject an audience question (or word) */
  rejectResponse(responseId: string): Promise<void> {
    return this.client.post<void>(`/live/responses/${responseId}/reject`, {});
  }

  /** Hide (default) or show again a word in a word cloud. Returns how many responses were updated. */
  setWordHidden(activityId: string, text: string, hide = true): Promise<LiveWordModerationResponse> {
    return this.client.post<LiveWordModerationResponse>(`/live/activities/${activityId}/words`, { text, hide });
  }
}
