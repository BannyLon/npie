import type { EnvironmentId } from "@t3tools/contracts";

/**
 * The cleanup pane's environment list. `null` means every environment is selected, which is the
 * default picker state — reading it as "none selected" left the pane claiming no environment was
 * connected while the rest of the usage page had data.
 */
export function environmentsForCleanup<T extends { readonly environmentId: EnvironmentId }>(
  environments: ReadonlyArray<T>,
  selected: ReadonlySet<EnvironmentId> | null,
): ReadonlyArray<T> {
  return environments.filter(
    (environment) => selected === null || selected.has(environment.environmentId),
  );
}
