"use server";

import { refresh, revalidatePath } from "next/cache";

import { parseRulesSubmission } from "@/lib/rules/settings";
import { saveActiveRules } from "@/lib/rules/repository";
import type { SaveRulesActionState } from "@/lib/rules/types";

export async function saveRulesAction(
  _previousState: SaveRulesActionState,
  formData: FormData,
): Promise<SaveRulesActionState> {
  const parsed = parseRulesSubmission(formData);

  if (!parsed.ok) {
    return {
      status: "invalid",
      errors: parsed.errors,
      message: "Check the highlighted fields and try again.",
    };
  }

  try {
    const result = await saveActiveRules({
      expectedVersion: parsed.expectedVersion,
      settings: parsed.settings,
    });

    if (result.status === "conflict") {
      return {
        status: "conflict",
        snapshot: result.snapshot,
        message: `Rules changed in another tab. The active version is now v${result.snapshot.version}. Reload the page to review the current rules before saving.`,
      };
    }

    revalidatePath("/rules");
    refresh();

    if (result.status === "unchanged") {
      return {
        status: "unchanged",
        snapshot: result.snapshot,
        message: "No changes to save.",
      };
    }

    return {
      status: "saved",
      snapshot: result.snapshot,
      message: `Rules v${result.snapshot.version} saved. New runs will use this version.`,
    };
  } catch {
    return {
      status: "error",
      message: "Rules could not be saved. Try again.",
    };
  }
}
