import { expect, it } from "@effect/vitest";
import { ServerNpmReleaseError } from "@t3tools/contracts";
import { cliReleaseIndexPageUrl } from "@t3tools/shared/cliRelease";
import * as Effect from "effect/Effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import * as Result from "effect/Result";

import * as NpmRelease from "./npmRelease.ts";

const nightly = "0.1.5-nightly.20261030.1";
const stable = "0.1.4";

const makeService = (pages: ReadonlyArray<unknown>, urls: string[] = [], status = 200) =>
  NpmRelease.make().pipe(
    Effect.provideService(
      HttpClient.HttpClient,
      HttpClient.make((request) => {
        urls.push(request.url);
        const page = Number(new URL(request.url).searchParams.get("page"));
        return Effect.succeed(
          HttpClientResponse.fromWeb(
            request,
            new Response(JSON.stringify(pages[page - 1] ?? []), { status }),
          ),
        );
      }),
    ),
  );

it.effect.each([
  { spec: "latest", version: stable },
  { spec: "nightly", version: nightly },
  { spec: stable, version: stable },
])("reads $spec from this build's GitHub releases, paging past other tracks", (fixture) =>
  Effect.gen(function* () {
    const urls: string[] = [];
    const service = yield* makeService(
      [
        [{ tag_name: `v${nightly}` }, { tag_name: "v0.1.6", draft: true }],
        [{ tag_name: `v${stable}` }],
      ],
      urls,
    );
    expect(yield* service.get({ spec: fixture.spec })).toEqual({ version: fixture.version });
    expect(urls.every((url) => url.startsWith(cliReleaseIndexPageUrl(1).split("?")[0]!))).toBe(
      true,
    );
  }),
);

it.effect("reports a release that is not published, or only drafted, as missing", () =>
  Effect.gen(function* () {
    const service = yield* makeService([[{ tag_name: "v0.1.6", draft: true }]]);
    expect(yield* service.get({ spec: "0.1.6" })).toBeNull();
    expect(yield* service.get({ spec: "nightly" })).toBeNull();
  }),
);

it.effect.each([
  { pages: [{ unexpected: true }], status: 200 },
  { pages: [[]], status: 403 },
])("reports an unavailable lookup rather than a missing release: $status", ({ pages, status }) =>
  Effect.gen(function* () {
    const service = yield* makeService(pages, [], status);
    const found = yield* service.get({ spec: "latest" }).pipe(Effect.result);
    expect(Result.isFailure(found)).toBe(true);
    if (Result.isFailure(found)) expect(found.failure).toBeInstanceOf(ServerNpmReleaseError);
  }),
);

it.effect.each(["--registry=https://example.com", "../other", "other-package@latest", "*", ""])(
  "rejects invalid release specs before any request: %s",
  (spec) =>
    Effect.gen(function* () {
      const urls: string[] = [];
      const service = yield* makeService([], urls);
      expect(Result.isFailure(yield* service.get({ spec }).pipe(Effect.result))).toBe(true);
      expect(urls).toEqual([]);
    }),
);
