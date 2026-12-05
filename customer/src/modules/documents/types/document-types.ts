export type StatementDownloadInfo = {
  url: string;
  headers: Record<string, string>;
};

export type KycDocument = {
  key: string;
  label: string;
  icon: string;
  url?: string;
};
