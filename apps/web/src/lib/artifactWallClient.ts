// Port placeholder: the local fork has no artifact-wall HTTP client. Returning no URL keeps
// ThreadTaskTrail compiling and simply omits image previews from decision options.
export function artifactFileUrl(_environmentId: unknown, _id: string): string | null {
  return null;
}
