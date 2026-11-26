import { T } from "gt-react";
import { CLI_INSTALL_COMMAND } from "~/branding";
import { cn } from "~/lib/utils";

import { CommandBlock } from "./CommandBlock";

/**
 * Setup steps for another computer: install this app there, then run `command`. The installer is
 * whatever this deployment publishes; without one the block says so rather than pointing at a
 * different product's installer.
 */
export function InstallT3Commands({
  command,
  className,
}: {
  readonly command: string;
  readonly className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      {CLI_INSTALL_COMMAND === null ? (
        <p className="text-xs text-muted-foreground">
          <T>
            Install Npie on that computer the same way this one was installed, then run the command
            below.
          </T>
        </p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            <T>Install on that computer</T>
          </p>
          <CommandBlock command={CLI_INSTALL_COMMAND} />
        </>
      )}
      <p className="text-xs text-muted-foreground">
        <T>Then</T>
      </p>
      <CommandBlock command={command} />
      <p className="text-xs text-muted-foreground">
        <T>
          Skip the install if <code className="font-mono">t3</code> is already on that computer. If{" "}
          <code className="font-mono">t3</code> is not found afterwards, add the folder the
          installer names to your PATH.
        </T>
      </p>
    </div>
  );
}
