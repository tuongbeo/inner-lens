/** Current Worker release version, pinned by the generated compatibility manifest. */
export const WORKER_RELEASE_VERSION = "0.2.1";

/** MCP implementation version, kept separate from release manifests to avoid transport drift. */
export const SERVICE_VERSION = WORKER_RELEASE_VERSION;

/** Version of the checked-in, self-contained chart widget renderer. */
export const WIDGET_RENDERER_VERSION = 1;
