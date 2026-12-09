export function websiteSsoOrigins(profile?: unknown): Readonly<{
  hub: string;
  callback: string;
  backchannels: readonly string[];
}> | null;
