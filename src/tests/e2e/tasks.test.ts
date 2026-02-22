import request from "supertest";
import { describe, expect, it, beforeAll, afterAll } from "@jest/globals";
import { createApp } from "../../app";
import { poolTest } from "../../infrastructure/database/db";

const app = createApp(poolTest);

async function resetDb() {
  await poolTest.query(`
    ALTER TABLE tasks DISABLE TRIGGER ALL;
    TRUNCATE tasks, task_events, idempotency_keys CASCADE;
    ALTER TABLE tasks ENABLE TRIGGER ALL;
  `);
}

describe("Task Workflow API - E2E Tests", () => {
  const workspaceId = "ws_123";
  const managerHeaders = {
    "X-Tenant-Id": "t_1",
    "X-Role": "manager",
    "X-User-Id": "m_1",
  };
  const agentHeaders = {
    "X-Tenant-Id": "t_1",
    "X-Role": "agent",
    "X-User-Id": "a_1",
  };

  beforeAll(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await resetDb();
    await poolTest.end();
  });

  // 1. Idempotent Create
  it("should return the same task on repeated create with identical Idempotency-Key", async () => {
    const payload = { title: "Idempotent Task", priority: "HIGH" };
    const headers = { ...managerHeaders, "Idempotency-Key": "idemp-key-001" };

    const res1 = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks`)
      .set(headers)
      .send(payload);
    expect(res1.status).toBe(201);

    const res2 = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks`)
      .set(headers)
      .send(payload);
    expect(res2.status).toBe(201);
    expect(res2.body.data.task_id).toBe(res1.body.data.task_id); // ID harus sama (tidak duplicate)
  });

  // 2. Invalid Transition Returns 409
  it("should return 409 Conflict for invalid state transition (NEW -> DONE)", async () => {
    // Create
    const createRes = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks`)
      .set(managerHeaders)
      .send({ title: "Task 2" });
    const taskId = createRes.body.data.task_id;
    const currentVersion = createRes.body.data.version;

    // Transition NEW to DONE (Invalid)
    const transitionRes = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks/${taskId}/transition`)
      .set({ ...managerHeaders, "If-Match-Version": currentVersion.toString() })
      .send({ to_state: "DONE" });

    expect(transitionRes.status).toBe(409);
    expect(transitionRes.body.message).toMatch(/Cannot transition/);
  });

  // 3. Agent Cannot Complete Unassigned Task
  it("should prevent agent from completing a task not assigned to them", async () => {
    const createRes = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks`)
      .set(managerHeaders)
      .send({ title: "Task 3" });
    const taskId = createRes.body.data.task_id;

    // Agent attempts transition (Unauthorized / 403 Forbidden based on Domain logic)
    const transitionRes = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks/${taskId}/transition`)
      .set({ ...agentHeaders, "If-Match-Version": "1" })
      .send({ to_state: "IN_PROGRESS" });

    expect(transitionRes.status).toBe(403);
    expect(transitionRes.body.message).toMatch(/Agent can only/);
  });

  // 4. Optimistic Locking Version Conflict
  it("should return 409 Conflict on concurrent update (Optimistic Locking)", async () => {
    const createRes = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks`)
      .set(managerHeaders)
      .send({ title: "Task 4" });
    const taskId = createRes.body.data.task_id;

    // Request 1 success (Version 1 -> 2)
    const assignRes1 = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks/${taskId}/assign`)
      .set({ ...managerHeaders, "If-Match-Version": "1" })
      .send({ assignee_id: "a_1" });
    expect(assignRes1.status).toBe(200);

    // Request 2 use old version (Version 1) -> Failed
    const assignRes2 = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks/${taskId}/assign`)
      .set({ ...managerHeaders, "If-Match-Version": "1" })
      .send({ assignee_id: "a_2" });

    expect(assignRes2.status).toBe(409);
    expect(assignRes2.body.message).toBe("Version mismatch");
  });

  // 5. Outbox Event Created on Transition
  it("should create an outbox event when state transitions", async () => {
    const createRes = await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks`)
      .set(managerHeaders)
      .send({ title: "Task 5" });
    const taskId = createRes.body.data.task_id;

    // Transition to CANCELLED (Valid)
    await request(app)
      .post(`/v1/workspaces/${workspaceId}/tasks/${taskId}/transition`)
      .set({ ...managerHeaders, "If-Match-Version": "1" })
      .send({ to_state: "CANCELLED" });

    // Check Outbox via API Events
    const eventsRes = await request(app)
      .get("/v1/events?limit=10")
      .set({ ...managerHeaders, "If-Match-Version": "1" });
    expect(eventsRes.status).toBe(200);

    // Make sure there is event 'TaskStateChanged' for given taskId
    const hasTransitionEvent = eventsRes.body.data.some(
      (e: any) =>
        e.task_id === taskId &&
        e.event_type === "TaskStateChanged" &&
        e.payload.newState === "CANCELLED"
    );
    expect(hasTransitionEvent).toBe(true);
  });
});
