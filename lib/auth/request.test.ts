import { expect, it } from "vitest";
import { authFailure } from "./request";

it("is null when the request worked", async () => {
  expect(await authFailure(Promise.resolve({ data: {}, error: null }))).toBeNull();
  expect(await authFailure(Promise.resolve(null))).toBeNull();
});

it("reads the auth service's code from a thrown or a returned error", async () => {
  const body = { code: "INVALID_TOKEN", status: 400 };
  expect(await authFailure(Promise.reject(Object.assign(new Error("x"), { status: 401, code: "bad_jwt", error: body })))).toEqual(body);
  expect(await authFailure(Promise.resolve({ error: body }))).toEqual(body);
});

it("still reports a failure when there is no answer at all", async () => {
  expect(await authFailure(Promise.reject(new TypeError("offline")))).toEqual({ code: undefined, status: undefined });
});
