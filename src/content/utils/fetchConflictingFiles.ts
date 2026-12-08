import { RestEndpointMethodTypes } from "@octokit/rest";
import * as Yup from "yup";

type PullRequest =
  RestEndpointMethodTypes["pulls"]["list"]["response"]["data"][number];

const CONFLICT_CONDITION_TYPE = "PULL_REQUEST_MERGE_CONFLICT_STATE";

const mergeBoxSchema = Yup.object({
  mergeRequirements: Yup.object({
    conditions: Yup.array(
      Yup.object({
        type: Yup.string().required(),
        conflicts: Yup.array(Yup.string().required()).optional(),
      }),
    ).required(),
  }).required(),
});

/**
 * GitHub's REST/GraphQL API doesn't expose conflicting files, but the PR page's
 * own `page_data/merge_box` JSON endpoint does. Same-origin fetch with session cookies.
 */
export async function fetchConflictingFiles(
  pr: PullRequest,
): Promise<string[]> {
  const url = `${pr.html_url}/page_data/merge_box?merge_method=MERGE&bypass_requirements=false`;
  const response = await fetch(url, {
    credentials: "include",
    headers: {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
  });
  if (!response.ok) {
    throw new Error(`merge_box request failed: ${response.status}`);
  }

  const data = mergeBoxSchema.cast(await response.json(), {
    stripUnknown: true,
  });
  const condition = data.mergeRequirements.conditions.find(
    (c) => c.type === CONFLICT_CONDITION_TYPE,
  );
  return condition?.conflicts ?? [];
}
