import { addAiSummaryButtonToComparePage } from "./content/addAiSummaryToComparePage";
import { addPrTitleFromJira } from "./content/addPrTitleFromJira";
import { addDescriptionTemplate } from "./content/addDescriptionTemplate";
import {
  extractJiraIssueKeyFromBranch,
  isOnComparePage,
} from "./content/utils/comparePageUtils";
import { getInstanceConfig } from "./getInstanceConfig";
import { getSettings, InstanceConfig, JiraService, Settings } from "./services";

getSettings({
  onSuccess: handleContentChange,
});

async function handleContentChange(settings: Settings) {
  const instanceConfig = getInstanceConfig(settings);
  if (!instanceConfig) return;

  await executeScripts(instanceConfig, settings);
}

async function executeScripts(
  instanceConfig: InstanceConfig,
  settings: Settings,
) {
  if (!isOnComparePage(instanceConfig)) return;

  try {
    console.log("[Compare Page] Features:", JSON.stringify(settings.features));

    if (settings.features.descriptionTemplate) {
      addDescriptionTemplate(settings);
    }

    // AI summaries are triggered manually via button, never automatically
    addAiSummaryButtonToComparePage(instanceConfig, settings);

    const issueKey = extractJiraIssueKeyFromBranch(settings);
    console.log("[Compare Page] Issue key:", issueKey);

    if (settings.features.prTitleFromJira && issueKey) {
      try {
        const jiraData = await JiraService.fetchJiraIssueFull(issueKey);
        addPrTitleFromJira(issueKey, jiraData);
      } catch (error) {
        console.error("[Compare Page] JIRA fetch failed:", error);
      }
    }
  } catch (err) {
    alert(
      "Error in content_compare_page-script. Check console and report if the issue persists.",
    );
    console.error(err);
  }
}
