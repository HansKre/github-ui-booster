import React from "react";
import { createRoot } from "react-dom/client";
import { AiSummaryButton } from "../components/AiSummaryButton";
import { InstanceConfig, JiraService, Settings } from "../services";
import { addAiCodeSummary } from "./addAiCodeSummary";
import { addAiSummary } from "./addAiSummary";
import { extractJiraIssueKeyFromBranch } from "./utils/comparePageUtils";

const MARKER_CLASS = "gh-ui-booster-ai-summary-compare-btn";

export function addAiSummaryButtonToComparePage(
  instanceConfig: InstanceConfig,
  settings: Settings,
) {
  if (!settings.features.aiSummary && !settings.features.aiCodeSummary) return;
  if (document.querySelector(`.${MARKER_CLASS}`)) return;

  const textArea =
    document.querySelector<HTMLTextAreaElement>("#pull_request_body");
  if (!textArea) return;

  const container = document.createElement("span");
  container.className = MARKER_CLASS;
  container.style.marginRight = "8px";

  // New UI: directly left of the "Create pull request" button group
  const createButtonGroup = document
    .querySelector(".hx_create-pr-button")
    ?.closest(".d-flex.my-2");
  if (createButtonGroup?.parentElement) {
    container.style.alignSelf = "center";
    createButtonGroup.parentElement.insertBefore(container, createButtonGroup);
  } else {
    textArea
      .closest("tab-container")
      ?.insertAdjacentElement("afterend", container);
  }

  const handleClick = async () => {
    const issueKey = extractJiraIssueKeyFromBranch(settings);

    if (settings.features.aiSummary && issueKey) {
      const jiraData = await JiraService.fetchJiraIssueFull(issueKey);
      await addAiSummary(issueKey, jiraData, textArea);
    }

    if (settings.features.aiCodeSummary) {
      await addAiCodeSummary(instanceConfig, settings, { textArea });
    }
  };

  createRoot(container).render(
    <React.StrictMode>
      <AiSummaryButton onClick={handleClick} />
    </React.StrictMode>,
  );
}
