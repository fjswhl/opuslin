export function checkWwwRedirect(): Promise<void>;
export function checkSite(): Promise<void>;
export function checkUsage(options: {
  token?: string;
  account?: string;
  db?: string;
}): Promise<void>;
