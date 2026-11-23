// Port placeholder: the local fork does not ship the artifact wall subscription yet.
// ThreadTaskTrail uses this only to attach image previews to decision options; returning an
// empty collection disables those previews while keeping the task-step feature functional.
export interface WallArtifactStub {
  readonly id: string;
  readonly name: string;
  readonly path: string;
  readonly kind: string;
  readonly createdAt?: string;
}

export function useWallArtifacts(
  _environmentId?: unknown,
  _threadId?: string,
  _scope?: string,
  _enabled?: boolean,
): { readonly artifacts: readonly WallArtifactStub[] } {
  return { artifacts: [] };
}
