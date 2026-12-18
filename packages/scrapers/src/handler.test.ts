import { beforeEach, describe, expect, it, vi } from "vitest";
import { handler, MAX_HOPS } from "./handler.ts";
import type { ImportCursor } from "./run.ts";

const CURSOR: ImportCursor = {
  runStart: "2026-12-18T04:00:00.000Z",
  units: [{ kind: "reachout", code: "AA" }],
};
let next: ImportCursor | undefined;
const sent: Record<string, unknown>[] = [];

vi.mock("./run.ts", () => ({
  importAll: async () => ({ results: [], stored: 0, failed: 0, next }),
}));

vi.mock("@aws-sdk/client-lambda", () => ({
  LambdaClient: class {
    async send(command: { input: Record<string, unknown> }) {
      sent.push(command.input);
    }
  },
  InvokeCommand: class {
    constructor(public input: Record<string, unknown>) {}
  },
}));

process.env.AWS_LAMBDA_FUNCTION_NAME = "swoli-test-importer";

beforeEach(() => {
  sent.length = 0;
  next = CURSOR;
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("handler", () => {
  it("hands unfinished work to a new invocation of itself", async () => {
    await handler({});
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      FunctionName: "swoli-test-importer",
      InvocationType: "Event",
    });
    expect(
      JSON.parse(new TextDecoder().decode(sent[0]!.Payload as Uint8Array)),
    ).toEqual({ resume: CURSOR, hop: 1 });
  });

  it("gives up and counts a failure at the hop limit", async () => {
    const out = await handler({ hop: MAX_HOPS - 1 });
    expect(sent).toEqual([]);
    expect(out.failed).toBe(1);
  });

  it("does not continue a finished import", async () => {
    next = undefined;
    const out = await handler({});
    expect(sent).toEqual([]);
    expect(out.failed).toBe(0);
  });
});
