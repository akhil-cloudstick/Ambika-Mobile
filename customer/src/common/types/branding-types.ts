// The subset of backend commonModels.Public this app draws.
export type Branding = {
  name: string;
  legalName: string;
  // Server-root-relative ("/api/v1/public/branding/:code/logo?v=…"); empty means "use the bundled mark".
  logoUrl: string;
};
